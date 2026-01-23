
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

    // 3. Create Subscription (instead of Checkout Session)
    // This allows us to use Custom Payment Flow (Elements)
    const subscription = await stripe.subscriptions.create({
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
        // 7-day free trial for Professional Basic and Mercadito Basic
        trial_period_days: (planType === 'PROFESSIONAL_BASIC' || planType === 'MERCADITO_BASIC') ? 7 : undefined,
    });
    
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
        
        // CRITICAL FIX: Only allow SetupIntent fallback for TRIAL plans.
        const isTrial = (planType === 'PROFESSIONAL_BASIC' || planType === 'MERCADITO_BASIC');

        if (!isTrial) {
            // RETRY STRATEGY: 
            // Sometimes expansion fails or PI isn't ready. We try to fetch the invoice explicitly.
            if (latestInvoice && latestInvoice.id) {
                try {
                    console.log(`[STRIPE_CHECKOUT] Retrying fetch for invoice ${latestInvoice.id}...`);
                    const reloadedInvoice = await stripe.invoices.retrieve(latestInvoice.id, {
                        expand: ['payment_intent']
                    });
                    
                    const invAny = reloadedInvoice as any;
                    
                    if (invAny.payment_intent && typeof invAny.payment_intent === 'object') {
                        console.log("[STRIPE_CHECKOUT] Recovered PaymentIntent from retry.");
                        clientSecret = invAny.payment_intent.client_secret as string;
                        flowType = 'payment';
                    }
                } catch (retryErr) {
                    console.error("[STRIPE_CHECKOUT] Invoice retry failed:", retryErr);
                }
            }
        }
        
        // If STILL no clientSecret after retry...
        if (!clientSecret && !isTrial) {
             console.error("[STRIPE_CHECKOUT] PAID PLAN missing PaymentIntent after retry. Aborting.", {
                planType,
                latestInvoiceStatus: latestInvoice?.status,
                paymentIntent: latestInvoice?.payment_intent
            });
            throw new Error("Error initiating payment: The payment system could not generate a charge. Please contact support.");
        }

        // Only for trials (or if we recovered above, this block won't run due to flow control, 
        // wait, I need to structure this cleanly. 'if (!clientSecret)' check is better.)
        
        if (!clientSecret) {
             // Only for trials, we use SetupIntent fallback to ensure card collection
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
        subscriptionId: subscription.id, 
        clientSecret: clientSecret,
        flowType: flowType
    });
  } catch (error: any) {
    console.error("[STRIPE_CHECKOUT]", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
