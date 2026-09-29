
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { ownsStripeSubscription } from "@/lib/stripe-ownership";
import { parseBody } from "@/lib/parse-body";
import { stripeUpdateSubBody } from "@/lib/schemas";
import {
  invoiceClientSecret,
  isZeroAmountInvoice,
  readInvoiceAmountDue,
} from "@/lib/stripe-invoice";

export async function POST(req: Request) {
  let subIdDebug = "unknown";
  let promoIdDebug = "unknown";

  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const sessionUserId = Number(session.user.id);
    if (!Number.isInteger(sessionUserId)) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const parsed = parseBody(stripeUpdateSubBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { subscriptionId, promotionCodeId } = parsed.data;
    subIdDebug = subscriptionId;
    promoIdDebug = promotionCodeId;

    const subId = subscriptionId.trim();
    const promoId = promotionCodeId.trim();

    // STRATEGY CHANGE: "Update" on an incomplete initial subscription doesn't reliable re-calculate the initial invoice in Stripe.
    // Instead, we will CANCEL the current incomplete subscription and CREATE A NEW ONE with the coupon applied from the start.
    // This guarantees the invoice generation is correct (e.g. $0 if 100% off).

    // 1. Fetch current subscription to get parameters
    const currentSub = await stripe.subscriptions.retrieve(subId);

    // Esta ruta cancela y recrea la suscripción, así que sin comprobar la
    // propiedad cualquiera podía cancelar la suscripción de otro usuario.
    if (!await ownsStripeSubscription(currentSub, sessionUserId)) {
      console.warn(`[UPDATE_SUBSCRIPTION] Usuario ${sessionUserId} intentó modificar ${subId}`);
      return new NextResponse("Forbidden", { status: 403 });
    }

    // El descuento se revalida contra Stripe aquí, y no se confía en que el
    // cliente venga de /verify-coupon: el id del código promocional viaja por el
    // navegador y se puede sustituir por otro cualquiera.
    const promo = await stripe.promotionCodes.retrieve(promoId).catch(() => null);
    if (!promo || !promo.active) {
      return NextResponse.json({ error: "El código de descuento no es válido." }, { status: 400 });
    }
    // Los tipos de Stripe envuelven la respuesta, así que se lee con un tipo
    // acotado a los dos campos que se comprueban.
    const promoFields = promo as unknown as {
      coupon?: string | { valid?: boolean };
      customer?: string | { id?: string } | null;
    };
    const promoCoupon = typeof promoFields.coupon === "string" ? null : promoFields.coupon;
    if (promoCoupon && promoCoupon.valid === false) {
      return NextResponse.json({ error: "El código de descuento ya no es válido." }, { status: 400 });
    }
    // Un código restringido a un cliente concreto solo vale para ese cliente.
    const promoCustomerId =
      typeof promoFields.customer === "string" ? promoFields.customer : promoFields.customer?.id;
    const subCustomerId = typeof currentSub.customer === "string" ? currentSub.customer : currentSub.customer?.id;
    if (promoCustomerId && promoCustomerId !== subCustomerId) {
      console.warn(`[UPDATE_SUBSCRIPTION] Usuario ${sessionUserId} intentó usar el código ${promoId} de otro cliente`);
      return NextResponse.json({ error: "El código de descuento no es válido." }, { status: 400 });
    }
    console.log(`[UPDATE_SUBSCRIPTION] Código ${promoId} aplicado por el usuario ${sessionUserId}`);
    
    // Only use recreation strategy if it's incomplete/trialing (new signup flow).
    // If it's an active running subscription, we should stick to update (but this endpoint seems used mainly for checkout).
    if (currentSub.status !== 'incomplete' && currentSub.status !== 'trialing') {
        // Fallback to old update logic for active subs (if any)
         const updateParams: any = {
             expand: ['latest_invoice.confirmation_secret'],
             discounts: [{ promotion_code: promoId }],
         };
         const updatedStr = await stripe.subscriptions.update(subId, updateParams);
         // ... (simplified return for this edge case)
         return NextResponse.json({ success: true });
    }

    console.log(`[UPDATE_SUBSCRIPTION] Canceling old incomplete sub ${subId}...`);
    await stripe.subscriptions.cancel(subId);

    // 2. Create NEW subscription
    const createParams: any = {
        customer: currentSub.customer as string,
        items: currentSub.items.data.map(i => ({ price: i.price.id, quantity: i.quantity })),
        payment_behavior: 'default_incomplete',
        payment_settings: { save_default_payment_method: 'on_subscription' },
        expand: ['latest_invoice.confirmation_secret', 'pending_setup_intent'],
        metadata: currentSub.metadata,
        trial_period_days: (currentSub as any).trial_period_days || undefined,
    };

    createParams.discounts = [{ promotion_code: promoId }];
    // El cupón vale para este periodo. Al terminar, el usuario vuelve a la
    // pasarela y lo escribe otra vez; Stripe no lo cobra solo el mes siguiente.
    createParams.cancel_at_period_end = true;

    console.log(`[UPDATE_SUBSCRIPTION] Creating NEW sub with discount...`);
    const newSub = await stripe.subscriptions.create(createParams);
    
    // 3. Handle Response (Invoice Validation)
    let latestInvoice = newSub.latest_invoice as any;
    let newClientSecret = null;
    let amountDue = 0;
    let flowType = 'payment';

    if (latestInvoice && typeof latestInvoice === 'object') {
        amountDue = readInvoiceAmountDue(latestInvoice) ?? 0;
        const piSecret = invoiceClientSecret(latestInvoice);
        const setup = newSub.pending_setup_intent as any;

        console.log(`[UPDATE_SUBSCRIPTION] New Sub ${newSub.id} - Amount Due: ${amountDue}`);

        if (amountDue === 0 || isZeroAmountInvoice(latestInvoice)) {
            // Cupón 100% o trial: no hay PaymentIntent. Guardamos la tarjeta.
            if (setup && setup.client_secret) {
                newClientSecret = setup.client_secret;
                flowType = 'setup';
                console.log("[UPDATE_SUBSCRIPTION] Using auto-generated SetupIntent from sub.");
            } else {
                 console.log("[UPDATE_SUBSCRIPTION] Creating standalone SetupIntent...");
                const setupIntent = await stripe.setupIntents.create({
                    customer: newSub.customer as string,
                    payment_method_types: ['card'],
                    metadata: {
                        subscriptionId: newSub.id,
                        userId: String(session.user.id)
                    }
                });
                newClientSecret = setupIntent.client_secret;
                flowType = 'setup';
            }
        } else {
             if (piSecret) {
                 newClientSecret = piSecret;
                 flowType = 'payment';
             } else {
                 console.error("No confirmation_secret generated for non-zero amount");
             }
        }
    }

    // UPDATE DB with new Sub ID (so webhook finds the right record to update status later)
    await prisma.subscription.update({
        where: { userId: sessionUserId },
        data: {
            stripeCustomerId: newSub.customer as string,
            cancelAtPeriodEnd: true,
        }
    });

    return NextResponse.json({
        success: true,
        newSubscriptionId: newSub.id,
        clientSecret: newClientSecret,
        amountDue: amountDue,
        currency: newSub.currency,
        flowType: flowType
    });

  } catch (error: any) {
    console.error(`[UPDATE_SUBSCRIPTION] Sub: '${subIdDebug}', Promo: '${promoIdDebug}'`, error);
    return NextResponse.json({
        error: "No se pudo aplicar el descuento. Intenta de nuevo."
    }, { status: 500 });
  }
}
