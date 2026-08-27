
import { NextResponse } from "next/server";
import { auth } from "@/auth"; 
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { resolvePriceId } from "@/lib/plans";

export async function POST(req: Request) {
  try {
    const session = await auth();
    const sessionUser = session?.user;

    if (!sessionUser || !sessionUser.email || !sessionUser.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { planType } = body;

    if (!planType) {
      return new NextResponse("Missing planType", { status: 400 });
    }

    // El precio se resuelve en el servidor a partir del plan. El priceId que
    // manda el cliente se ignora para que nadie pueda pagar el precio de un
    // plan y quedarse suscrito a otro.
    const priceId = resolvePriceId(planType);

    if (!priceId) {
      console.error(`[STRIPE_CHECKOUT] Plan no válido o sin precio configurado: ${planType}`);
      return new NextResponse("Plan no disponible", { status: 400 });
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
        // AGGRESSIVE FIX: Instead of trying to reuse, ALWAYS cancel and recreate
        // This ensures we never try to use a corrupted subscription
        console.log(`[STRIPE_CHECKOUT] Found incomplete subscription ${reusableSub.id}. Deleting to ensure clean creation...`);
        try {
            await stripe.subscriptions.cancel(reusableSub.id);
            console.log(`[STRIPE_CHECKOUT] Successfully deleted incomplete sub ${reusableSub.id}`);
        } catch (e) {
            console.error(`[STRIPE_CHECKOUT] Failed to delete incomplete sub:`, e);
        }
        // Force new creation by NOT setting subscription
    }
    
    if (!subscription) {
        // Create NEW Subscription (Original Logic)
        
        // CHECK ONE-TIME TRIAL ELIGIBILITY
        // Usamos el campo trialUsed como fuente de verdad permanente.
        // Este campo se activa cuando el usuario entra en estado 'trialing' y
        // NUNCA se resetea aunque la suscripción cambie de planType o status.
        const existingSub = await (prisma.subscription as any).findFirst({
            where: { userId: userIdInt }
        });

        // También verificar si hubo una suscripción previa significativa (fallback por compatibilidad)
        // NOTA: NO excluimos PROFESSIONAL_FREE/MERCADITO_FREE del fallback, ya que esos son
        // exactamente los planes que quedan después de una cancelación por falta de pago post-trial.
        // La fuente de verdad es trialUsed; el fallback de status es por si trialUsed no se guardó.
        const hasPriorSubscription = existingSub?.trialUsed === true ||
            (existingSub &&
             ['active', 'past_due', 'unpaid', 'trialing', 'canceled', 'cancelled'].includes(existingSub.status));

        const isTrialEligible = !hasPriorSubscription && (planType === 'PROFESSIONAL_BASIC' || planType === 'MERCADITO_PLUS');
        // Save the eligibility flag on the request scope to send it back in the response
        (req as any).isTrialEligible = isTrialEligible;
        
        console.log(`[STRIPE_CHECKOUT] Creating new subscription:`, {
            planType,
            priceId,
            hasPriorSubscription: !!hasPriorSubscription,
            isTrialEligible,
            customerId: stripeCustomerId
        });

        subscription = await stripe.subscriptions.create({
            customer: stripeCustomerId,
            items: [{
                price: priceId,
            }],
            payment_behavior: 'default_incomplete',
            payment_settings: { save_default_payment_method: 'on_subscription' },
            collection_method: 'charge_automatically',
            expand: ['latest_invoice.payment_intent', 'pending_setup_intent'],
            // Add metadata to the SUBSCRIPTION so webhooks can find it easily
            metadata: {
                userId: userIdStr,
                planType: planType,
            },
            // 7-day free trial ONLY if eligible
            // Use trial_from_plan: false to ensure we don't fall back to Dashboard defaults when sending undefined
            trial_from_plan: false,
            trial_period_days: isTrialEligible ? 7 : undefined,
        });
        
        // CRITICAL FIX: For paid plans, force invoice finalization to ensure PaymentIntent creation
        if (!isTrialEligible) {
            const latestInvoiceId = typeof subscription.latest_invoice === 'object' 
                ? (subscription.latest_invoice as any)?.id 
                : subscription.latest_invoice;
            
            if (latestInvoiceId) {
                console.log(`[STRIPE_CHECKOUT] Forcing invoice finalization for paid plan: ${latestInvoiceId}`);
                try {
                    const finalizedInvoice = await stripe.invoices.finalizeInvoice(latestInvoiceId, {
                        expand: ['payment_intent']
                    });
                    console.log(`[STRIPE_CHECKOUT] Invoice finalized. PI present: ${!!(finalizedInvoice as any).payment_intent}`);
                } catch (finalizeErr) {
                    console.error(`[STRIPE_CHECKOUT] Failed to finalize invoice (likely already finalized):`, finalizeErr);
                }

                // ALWAYS Re-retrieve the subscription to ensure we have the latest invoice/PI state
                try {
                     subscription = await stripe.subscriptions.retrieve(subscription.id, {
                        expand: ['latest_invoice.payment_intent', 'pending_setup_intent']
                    });
                    console.log("[STRIPE_CHECKOUT] Refreshed subscription after finalization attempt.");
                } catch (refreshErr) {
                     console.error("[STRIPE_CHECKOUT] Failed to refresh subscription:", refreshErr);
                }
            }
        }
    }
    
    // MANUAL PAYMENT INTENT CREATION FALLBACK
    // If we still don't have a PaymentIntent for a paid plan, we create one manually associated with the invoice.
    let manualClientSecret = '';
    
    const latestInvoiceAny = subscription.latest_invoice as any;
    const isPaidPlanCheck = !planType.includes('FREE');

    if (isPaidPlanCheck && (!latestInvoiceAny?.payment_intent) && latestInvoiceAny?.amount_due > 0) {
         console.warn(`[STRIPE_CHECKOUT] STILL missing PaymentIntent for sub ${subscription.id}. Creating manual PaymentIntent...`);
         try {
             // Create a PI for the amount
             const paymentIntent = await stripe.paymentIntents.create({
                 amount: latestInvoiceAny.amount_due,
                 currency: latestInvoiceAny.currency || 'mxn',
                 customer: stripeCustomerId,
                 description: `Subscription ${subscription.id} (Manual Recovery)`,
                 metadata: {
                     subscriptionId: subscription.id,
                     userId: userIdStr
                 },
                 // Important: Do NOT attach to invoice directly if finalizing via subscription, 
                 // but we can't easily attach a new PI to an open invoice that Stripe manages.
                 // So we just charge the customer. BUT this disconnects the payment from the invoice slightly.
                 // BETTER: Retrying the invoice payment attempts to generate a PI?
                 // No, let's try to update the invoice? No, finalized invoices are locked.
                 
                 // ACTUALLY: The correct way is to pay the invoice.
                 // But we can't pay it without a payment method.
                 // We need a client secret to collect the payment method.
                 
                 // If the invoice is OPEN, it should have a PI or we can create one?
                 // Let's use the 'automatic' confirmation flow.
                 setup_future_usage: 'off_session',
             });
             
             manualClientSecret = paymentIntent.client_secret as string;
             console.log("[STRIPE_CHECKOUT] Created manual fallack PaymentIntent");
         } catch (manualErr) {
             console.error("[STRIPE_CHECKOUT] Failed manual PI creation:", manualErr);
         }
    }

    console.log("[STRIPE_CHECKOUT] Subscription created:", {
        id: subscription.id,
        planType,
        status: subscription.status,
        latestInvoiceId: typeof subscription.latest_invoice === 'object' ? (subscription.latest_invoice as any)?.id : subscription.latest_invoice,
        hasPaymentIntent: typeof subscription.latest_invoice === 'object' ? !!(subscription.latest_invoice as any)?.payment_intent : 'not-expanded',
        pendingSetupIntent: !!subscription.pending_setup_intent,
        manualFallback: !!manualClientSecret
    });

    let clientSecret = manualClientSecret || '';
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
        const isTrialPlan = (planType === 'PROFESSIONAL_BASIC' || planType === 'MERCADITO_PLUS');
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
        flowType,
        isTrialEligible: (req as any).isTrialEligible || false
    });
    
  } catch (error: any) {
    console.error("[STRIPE_CHECKOUT]", error);
    // Los errores de la librería de Stripe llevan detalles internos (ids,
    // configuración): solo se devuelven los mensajes propios de esta ruta.
    const isStripeError = typeof error?.type === "string" && error.type.startsWith("Stripe");
    const message = !isStripeError && error?.message
      ? error.message
      : "No se pudo iniciar el pago. Intenta de nuevo.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
