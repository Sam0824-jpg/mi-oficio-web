
import { NextResponse } from "next/server";
import { auth } from "@/auth"; 
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { resolvePriceId } from "@/lib/plans";
import { isTrialEligibleFor } from "@/lib/trial";
import { parseBody } from "@/lib/parse-body";
import { stripeCheckoutBody } from "@/lib/schemas";
import {
    invoiceClientSecret,
    isPaidInvoice,
    isZeroAmountInvoice,
    readInvoiceAmountDue,
} from "@/lib/stripe-invoice";

export async function POST(req: Request) {
  try {
    const session = await auth();
    const sessionUser = session?.user;

    if (!sessionUser || !sessionUser.email || !sessionUser.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const parsed = parseBody(stripeCheckoutBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { planType } = parsed.data;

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

    // 1. Check for existing Stripe Customer ID in Subscription table.
    // Se lee ANTES de cualquier escritura: más abajo esta misma petición puede
    // crear la fila de suscripción, y si la elegibilidad de la prueba se
    // calculara después vería su propio rastro.
    const subscriptionBeforeCheckout = await prisma.subscription.findUnique({
        where: { userId: userIdInt }
    });
    let stripeCustomerId = subscriptionBeforeCheckout?.stripeCustomerId;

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
    } else {
        // Un cupón anterior (p. ej. 100%) se queda pegado al cliente y Stripe lo
        // aplica solo, dejando la factura en $0. Así nunca aparece la pasarela
        // para escribir el código otra vez en el cobro del mes.
        try {
            await stripe.customers.update(stripeCustomerId, { discounts: '' } as never);
            console.log("[STRIPE_CHECKOUT] Descuentos del cliente limpiados.");
        } catch (clearErr) {
            console.warn("[STRIPE_CHECKOUT] No se pudieron limpiar descuentos del cliente:", clearErr);
        }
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
        // Regla compartida con la pantalla de suscripción, para que lo que ve el
        // usuario y lo que hace Stripe no puedan discrepar. Da igual si la cuenta
        // se creó por email, Google o Facebook: todas llegan aquí con una
        // suscripción gratuita 'active', que no cuenta como historial.
        const isTrialEligible = isTrialEligibleFor(
            subscriptionBeforeCheckout ? [subscriptionBeforeCheckout] : [],
            planType
        );
        // Save the eligibility flag on the request scope to send it back in the response
        (req as any).isTrialEligible = isTrialEligible;
        
        console.log(`[STRIPE_CHECKOUT] Creating new subscription:`, {
            planType,
            priceId,
            trialUsed: subscriptionBeforeCheckout?.trialUsed ?? null,
            priorStatus: subscriptionBeforeCheckout?.status ?? null,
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
            // Vacío a propósito: si no, Stripe hereda el cupón del cliente y
            // salta la pasarela. El código se escribe a mano en el checkout.
            discounts: [],
            expand: ['latest_invoice.confirmation_secret', 'pending_setup_intent'],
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
                        expand: ['confirmation_secret']
                    });
                    console.log(`[STRIPE_CHECKOUT] Invoice finalized. Secret present: ${!!invoiceClientSecret(finalizedInvoice)}`);
                } catch (finalizeErr) {
                    console.error(`[STRIPE_CHECKOUT] Failed to finalize invoice (likely already finalized):`, finalizeErr);
                }

                // ALWAYS Re-retrieve the subscription to ensure we have the latest invoice/PI state
                try {
                     subscription = await stripe.subscriptions.retrieve(subscription.id, {
                        expand: ['latest_invoice.confirmation_secret', 'pending_setup_intent']
                    });
                    console.log("[STRIPE_CHECKOUT] Refreshed subscription after finalization attempt.");
                } catch (refreshErr) {
                     console.error("[STRIPE_CHECKOUT] Failed to refresh subscription:", refreshErr);
                }
            }
        }
    }
    
    console.log("[STRIPE_CHECKOUT] Subscription created:", {
        id: subscription.id,
        planType,
        status: subscription.status,
        latestInvoiceId: typeof subscription.latest_invoice === 'object' ? (subscription.latest_invoice as any)?.id : subscription.latest_invoice,
        hasClientSecret: typeof subscription.latest_invoice === 'object' ? !!invoiceClientSecret(subscription.latest_invoice) : 'not-expanded',
        pendingSetupIntent: !!subscription.pending_setup_intent
    });

    let clientSecret = '';
    let flowType = 'payment';

    const pendingSetupIntent = subscription.pending_setup_intent as any;
    const latestInvoice = subscription.latest_invoice as any;
    const invoiceSecret = invoiceClientSecret(latestInvoice);

    if (pendingSetupIntent && pendingSetupIntent.client_secret) {
        // Prueba: hay que guardar la tarjeta, no cobrar todavía.
        clientSecret = pendingSetupIntent.client_secret;
        flowType = 'setup';
    } else if (invoiceSecret) {
        // Cobro inmediato. En clover el secret vive en confirmation_secret.
        clientSecret = invoiceSecret;
        flowType = 'payment';
    } else {
        console.warn("[STRIPE_CHECKOUT] Missing confirmation_secret for subscription:", subscription.id);

        let shouldThrowError = true;
        const latestInvoiceId = (latestInvoice && typeof latestInvoice === 'object') ? latestInvoice.id : latestInvoice;
        let finalInvoice = latestInvoice;

        if (latestInvoiceId) {
            try {
                console.log(`[STRIPE_CHECKOUT] Retrying fetch for invoice ${latestInvoiceId}...`);
                const reloadedInvoice = await stripe.invoices.retrieve(latestInvoiceId as string, {
                    expand: ['confirmation_secret']
                });
                finalInvoice = reloadedInvoice;

                const recoveredSecret = invoiceClientSecret(reloadedInvoice);
                if (recoveredSecret) {
                    console.log("[STRIPE_CHECKOUT] Recovered confirmation_secret from retry.");
                    clientSecret = recoveredSecret;
                    flowType = 'payment';
                    shouldThrowError = false;
                }
            } catch (retryErr) {
                console.error("[STRIPE_CHECKOUT] Invoice retry failed:", retryErr);
            }
        }

        const isTrialPlan = (planType === 'PROFESSIONAL_BASIC' || planType === 'MERCADITO_PLUS');
        const isPaid = isPaidInvoice(finalInvoice);
        const isZeroAmount = isZeroAmountInvoice(finalInvoice) || isZeroAmountInvoice(latestInvoice);
        const invoiceAmountDue = readInvoiceAmountDue(finalInvoice) ?? readInvoiceAmountDue(latestInvoice);

        if (!clientSecret) {
            // SetupIntent solo si no hay cobro pendiente: prueba, cupón 100%, o ya pagada.
            // Premium de pago real no debe caer a un hold de $1.
            if (isTrialPlan || isZeroAmount || isPaid) {
                console.log(`[STRIPE_CHECKOUT] Allowing SetupIntent for: Trial=${isTrialPlan}, Amount=${invoiceAmountDue}, Paid=${isPaid}`);
                shouldThrowError = false;
            } else {
                console.warn("[STRIPE_CHECKOUT] Paid plan missing confirmation_secret. Attempting strict recovery...");

                let recoveredPI = false;

                if (latestInvoiceId) {
                    try {
                        await new Promise(resolve => setTimeout(resolve, 2000));

                        let strictInv = await stripe.invoices.retrieve(latestInvoiceId as string, {
                            expand: ['confirmation_secret']
                        });

                        console.log(`[STRIPE_CHECKOUT] Strict Recovery Invoice: ID=${strictInv.id}, Status=${strictInv.status}, Amount=${strictInv.amount_due}, Secret=${!!invoiceClientSecret(strictInv)}`);

                        if (strictInv.status === 'draft') {
                            console.log(`[STRIPE_CHECKOUT] Invoice ${strictInv.id} is DRAFT. Forcing finalization...`);
                            strictInv = await stripe.invoices.finalizeInvoice(strictInv.id, {
                                expand: ['confirmation_secret']
                            });
                        }

                        finalInvoice = strictInv;
                        const strictSecret = invoiceClientSecret(strictInv);
                        if (strictSecret) {
                            clientSecret = strictSecret;
                            flowType = 'payment';
                            shouldThrowError = false;
                            recoveredPI = true;
                        } else if (isZeroAmountInvoice(strictInv) || isPaidInvoice(strictInv)) {
                            shouldThrowError = false;
                            recoveredPI = true;
                        }
                    } catch (e) {
                        console.error("Strict recovery failed", e);
                    }
                }

                if (!recoveredPI) {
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
