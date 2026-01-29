
import { NextResponse } from "next/server";
import { auth } from "@/auth"; 
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await auth();
    const sessionUser = session?.user;

    if (!sessionUser || !sessionUser.email || !sessionUser.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { priceId, planType } = body;

    if (!priceId || !planType) {
      return new NextResponse("Missing priceId or planType", { status: 400 });
    }

    const userIdStr = String(sessionUser.id);
    const userIdInt = parseInt(userIdStr);

    // 1. Check for existing Stripe Customer ID in Subscription table
    let stripeCustomerId = await prisma.subscription.findUnique({
        where: { userId: userIdInt }
    }).then(sub => sub?.stripeCustomerId);

    // VALIDATION: Check if this customer actually exists in Stripe (Test vs Live mode mismatch fix)
    if (stripeCustomerId) {
        try {
            const existingCustomer = await stripe.customers.retrieve(stripeCustomerId);
            if (existingCustomer.deleted) {
                console.log("Customer deleted in Stripe, creating new one.");
                stripeCustomerId = null; // Mark as null to recreate
            }
        } catch (error) {
            console.log("Customer not found in Stripe (likely mode switch), creating new one.");
            stripeCustomerId = null; // Error means it doesn't exist, so we recreate
        }
    }

    // 2. If not found (or invalid), create new Customer in Stripe
    if (!stripeCustomerId) {
        const customer = await stripe.customers.create({
            email: sessionUser.email,
            name: sessionUser.name || undefined,
            metadata: {
                userId: userIdStr
            }
        });
        stripeCustomerId = customer.id;
        
        // Update DB immediately to avoid future mismatches/race conditions logic
        await prisma.subscription.upsert({
            where: { userId: userIdInt },
            create: { userId: userIdInt, stripeCustomerId: customer.id, status: 'incomplete', planType: planType },
            update: { stripeCustomerId: customer.id }
        });
    }

    // 3. REUSE LOGIC: Check for existing 'incomplete' subscription for this plan
    // This prevents multiple $1 holds if user retries or refreshes
    let subscription;
    
    // List recent incomplete subscriptions
    const existingSubs = await stripe.subscriptions.list({
        customer: stripeCustomerId,
        status: 'incomplete',
        limit: 3, 
        expand: ['data.latest_invoice', 'data.pending_setup_intent'] // expand initially to check
    });

    const reusableSub = existingSubs.data.find(sub => 
        sub.metadata.planType === planType || 
        sub.items.data.some(item => item.price.id === priceId)
    );

    if (reusableSub) {
        console.log(`[STRIPE_CHECKOUT] Found existing incomplete subscription: ${reusableSub.id}`);
        // Refresh it to be absolutely sure we have the latest invoice state
        const refreshedSub = await stripe.subscriptions.retrieve(reusableSub.id, {
             expand: ['latest_invoice.payment_intent', 'pending_setup_intent']
        });

        // VALIDATION: Check if this subscription is actually usable
        let isValid = true;
        const latestInvoice = refreshedSub.latest_invoice as any;
        const isPaidPlan = (planType !== 'PROFESSIONAL_BASIC' && planType !== 'MERCADITO_BASIC'); // Approximation, or check trial logic

        // If it's a paid plan, we MUST have a PaymentIntent on the invoice
        if (isPaidPlan) {
            if (!latestInvoice || !latestInvoice.payment_intent) {
                 console.warn(`[STRIPE_CHECKOUT] Reusable sub ${reusableSub.id} starts a PAID plan but missing PaymentIntent. Marking invalid.`);
                 isValid = false;
            }
        }

        if (isValid) {
            subscription = refreshedSub;
            console.log(`[STRIPE_CHECKOUT] Successfully reused subscription: ${subscription.id}`);
        } else {
             // If invalid, cancel it to clean up and force new creation
             console.warn(`[STRIPE_CHECKOUT] Canceling invalid incomplete subscription ${reusableSub.id} to force recreation.`);
             try {
                await stripe.subscriptions.cancel(reusableSub.id);
             } catch (e) {
                console.error("Failed to cancel invalid sub", e);
             }
             subscription = undefined; // Force fallthrough to new creation
        }
    }
    
    if (!subscription) {
        // Create NEW Subscription (Original Logic)
        
        // CHECK ONE-TIME TRIAL ELIGIBILITY
        const hasPriorSubscription = await prisma.subscription.findFirst({
            where: {
                userId: userIdInt,
                // Check if they ever had a subscription (active or not)
                status: { in: ['active', 'past_due', 'canceled', 'unpaid', 'trialing'] },
            }
        });

        const isTrialEligible = !hasPriorSubscription && (planType === 'PROFESSIONAL_BASIC' || planType === 'MERCADITO_BASIC');

        subscription = await stripe.subscriptions.create({
            customer: stripeCustomerId,
            items: [{
                price: priceId,
            }],
            payment_behavior: 'default_incomplete',
            payment_settings: { save_default_payment_method: 'on_subscription' },
            expand: ['latest_invoice.payment_intent', 'pending_setup_intent'],
            // Add metadata to the SUBSCRIPTION so webhooks can find it easily
            metadata: {
                userId: userIdStr,
                planType: planType,
            },
            // 7-day free trial ONLY if eligible
            // IMPORTANT: If we pass 'undefined', Stripe Node SDK omits the key, causing Stripe to fall back to the Price's default trial.
            // If the Price has a trial configured in Dashboard, the user gets it again.
            // Passing 'null' explicitly tells Stripe "No trial" (overriding the plan default).
            // We cast to 'any' because strict stripe types expect number | undefined, but runtime accepts null.
            trial_period_days: (isTrialEligible ? 7 : null) as any,
        });
    }
    
    console.log("[STRIPE_CHECKOUT] Subscription created:", {
        id: subscription.id,
        planType,
        status: subscription.status,
        latestInvoiceId: typeof subscription.latest_invoice === 'object' ? (subscription.latest_invoice as any)?.id : subscription.latest_invoice,
        hasPaymentIntent: typeof subscription.latest_invoice === 'object' ? !!(subscription.latest_invoice as any)?.payment_intent : 'not-expanded',
        pendingSetupIntent: !!subscription.pending_setup_intent
    });

    let clientSecret = '';
    let flowType = 'payment';

    const pendingSetupIntent = subscription.pending_setup_intent as any;
    const latestInvoice = subscription.latest_invoice as any;

    if (pendingSetupIntent && pendingSetupIntent.client_secret) {
        // Case: Trial, we need to setup the card
        clientSecret = pendingSetupIntent.client_secret;
        flowType = 'setup';
    } else if (latestInvoice?.payment_intent?.client_secret) {
        // Case: Immediate Payment
        clientSecret = latestInvoice.payment_intent.client_secret;
        flowType = 'payment';
    } else {
        // Fallback Logic
        console.warn("[STRIPE_CHECKOUT] Missing PaymentIntent for subscription:", subscription.id);
        
        let shouldThrowError = true;
        let invoiceAmountDue = -1;

        // RETRY STRATEGY: 
        // Normalize Invoice ID
        const latestInvoiceId = (latestInvoice && typeof latestInvoice === 'object') ? latestInvoice.id : latestInvoice;
        
        // Track the most up-to-date invoice object we have
        let finalInvoice = latestInvoice;

        if (latestInvoiceId) {
            try {
                // Determine if we need to fetch/refetch
                // If we don't have an object, OR we don't have amount_due, OR we don't have clientSecret
                // OR if we suspect the object might be stale (e.g. missing PI on a paid/open invoice)
                let needFetch = typeof latestInvoice !== 'object' || invoiceAmountDue === -1 || !clientSecret;
                
                if (needFetch) {
                     console.log(`[STRIPE_CHECKOUT] Retrying fetch for invoice ${latestInvoiceId}...`);
                     const reloadedInvoice = await stripe.invoices.retrieve(latestInvoiceId as string, {
                        expand: ['payment_intent']
                    });
                     const invAny = reloadedInvoice as any;
                     finalInvoice = invAny; // Update reference
                    
                    if (reloadedInvoice.amount_due !== undefined) {
                        invoiceAmountDue = reloadedInvoice.amount_due;
                    }

                    if (invAny.payment_intent && typeof invAny.payment_intent === 'object') {
                        console.log("[STRIPE_CHECKOUT] Recovered PaymentIntent from retry.");
                        clientSecret = invAny.payment_intent.client_secret as string;
                        flowType = 'payment';
                        shouldThrowError = false;
                    }
                }
            } catch (retryErr) {
                console.error("[STRIPE_CHECKOUT] Invoice retry failed:", retryErr);
            }
        }

        // CRITICAL CHECK (Using finalInvoice):
        const isTrialPlan = (planType === 'PROFESSIONAL_BASIC' || planType === 'MERCADITO_BASIC');
        // Ensure saftey on status check using the FRESH invoice
        const isPaid = (finalInvoice?.status === 'paid') || (typeof finalInvoice === 'object' && finalInvoice.paid);
        const isZeroAmount = (invoiceAmountDue === 0);

        if (!clientSecret) {
            // ONLY Allow SetupIntent (Card Saving) IF:
            // 1. It is a Trial Plan
            // 2. Or the invoice amount is $0
            // 3. Or the invoice is already paid (rare edge case)
            if (isTrialPlan || isZeroAmount || isPaid) {
                console.log(`[STRIPE_CHECKOUT] Allowing SetupIntent for: Trial=${isTrialPlan}, Amount=${invoiceAmountDue}, Paid=${isPaid}`);
                shouldThrowError = false;
            } else {
                 // PAID PLAN MISSING PAYMENT INTENT
                 // User explicitly requested NO $1 holds (SetupIntent) for paid plans.
                 // So we MUST fail if we cannot find the PaymentIntent.
                 
                 console.warn("[STRIPE_CHECKOUT] Paid plan missing PI. Attempting strict recovery...");
                 
                 let recoveredPI = false;

                 if (latestInvoiceId) {
                     try {
                         // Wait 2 seconds for Stripe consistency
                         await new Promise(resolve => setTimeout(resolve, 2000));

                         // Force retrieve with expansion
                         let strictInv = await stripe.invoices.retrieve(latestInvoiceId as string, {
                             expand: ['payment_intent']
                         });
                         
                         console.log(`[STRIPE_CHECKOUT] Strict Recovery Invoice: ID=${strictInv.id}, Status=${strictInv.status}, Amount=${strictInv.amount_due}, PI=${(strictInv as any).payment_intent}`);

                         // FINALIZATION RECOVERY
                         if (strictInv.status === 'draft') {
                             console.log(`[STRIPE_CHECKOUT] Invoice ${strictInv.id} is DRAFT. Forcing finalization...`);
                             strictInv = await stripe.invoices.finalizeInvoice(strictInv.id, {
                                 expand: ['payment_intent']
                             });
                         }
                         
                         const strictInvAny = strictInv as any;

                         if (strictInvAny.payment_intent && typeof strictInvAny.payment_intent === 'object') {
                             clientSecret = strictInvAny.payment_intent.client_secret as string;
                             flowType = 'payment';
                             shouldThrowError = false;
                             recoveredPI = true;
                         }
                     } catch (e) {
                         console.error("Strict recovery failed", e);
                     }
                 }

                 if (!recoveredPI) {
                     // STRICT FAILURE: Do NOT fall back to SetupIntent for Paid Plans.
                     console.error("Critical: Paid Plan failed to generate PaymentIntent. Blocking SetupIntent fallback to avoid $1 hold.");
                     shouldThrowError = true; 
                 }
            }
        } else {
            shouldThrowError = false;
        }

        if (shouldThrowError) {
             throw new Error("Error: No se pudo generar el cobro directo. Por favor contacta soporte o intenta nuevamente.");
        }

        if (!clientSecret) {
             // Only for trials/free, we use SetupIntent fallback to ensure card collection
             // This logic is now strictly guarded by the 'if (isTrialPlan...)' block above.
             // If we are here, it MUST be a trial/free/paid-already scenario.
             
            const setupIntent = await stripe.setupIntents.create({
                customer: stripeCustomerId,
                payment_method_types: ['card'],
                metadata: {
                    subscriptionId: subscription.id,
                    userId: userIdStr
                }
            });
            
            if (setupIntent.client_secret) {
                clientSecret = setupIntent.client_secret;
                flowType = 'setup';
            } else {
                 throw new Error("Critical: Failed to generate any client secret.");
            }
        }
    }

    return NextResponse.json({ 
        clientSecret, 
        subscriptionId: subscription.id, 
        flowType 
    });
    
  } catch (error: any) {
    console.error("[STRIPE_CHECKOUT]", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
