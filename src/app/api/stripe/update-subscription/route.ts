
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { stripe } from "@/lib/stripe";

export async function POST(req: Request) {
  let subIdDebug = "unknown";
  let promoIdDebug = "unknown";

  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { subscriptionId, promotionCodeId, couponId } = await req.json();
    subIdDebug = subscriptionId;
    promoIdDebug = promotionCodeId || couponId;

    console.log(`[UPDATE_SUBSCRIPTION] Updating sub: ${subscriptionId} with promo: ${promotionCodeId}, coupon: ${couponId}`);

    if (!subscriptionId || (!promotionCodeId && !couponId)) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    const subId = subscriptionId.trim();
    const promoId = promotionCodeId ? promotionCodeId.trim() : null;
    const cId = couponId ? couponId.trim() : null;

    let updateParams: any = {
         expand: ['latest_invoice.payment_intent']
    };

    // Use 'discounts' array which is required for billing_mode=flexible and newer API versions
    if (cId) {
        updateParams.discounts = [{ coupon: cId }];
    } else if (promoId) {
        updateParams.discounts = [{ promotion_code: promoId }];
    }

    // CRITICAL: Force 'default_incomplete' to ensure a fresh PaymentIntent is generated for the new invoice/amount.
    // This allows the frontend PaymentElement to capture it immediately.
    updateParams.payment_behavior = 'default_incomplete';
    // Ensure we create a new invoice for this change immediately
    updateParams.proration_behavior = 'always_invoice';

    // Update the subscription
    const subscription = await stripe.subscriptions.update(subId, updateParams);

    let latestInvoice = subscription.latest_invoice as any;
    let newClientSecret = null;
    let amountDue = 0;

    // Fallback: If expansion failed or didn't return the object, fetch it explicitly
    if (latestInvoice && (typeof latestInvoice === 'string' || !latestInvoice.payment_intent)) {
        console.log(`[UPDATE_SUBSCRIPTION] Fetching invoice explicitly ${typeof latestInvoice === 'string' ? latestInvoice : latestInvoice.id}...`);
        const invoiceId = typeof latestInvoice === 'string' ? latestInvoice : latestInvoice.id;
        try {
            latestInvoice = await stripe.invoices.retrieve(invoiceId, {
                expand: ['payment_intent']
            });
        } catch (e) {
            console.error("[UPDATE_SUBSCRIPTION] Failed to retrieve invoice:", e);
        }
    }

    if (latestInvoice && typeof latestInvoice === 'object') {
        amountDue = latestInvoice.amount_due;
        const pi = latestInvoice.payment_intent as any;
        if (pi && typeof pi === 'object') {
            newClientSecret = pi.client_secret;
        } else if (pi && typeof pi === 'string') {
             // Deepest fallback (unlikely needed with invoice retrieve): Fetch PI
             console.log("[UPDATE_SUBSCRIPTION] Fetching PI explicitly...");
             const fullPi = await stripe.paymentIntents.retrieve(pi);
             newClientSecret = fullPi.client_secret;
        }
    }

    return NextResponse.json({
        success: true,
        clientSecret: newClientSecret,
        amountDue: amountDue,
        currency: subscription.currency
    });

  } catch (error: any) {
    console.error("[UPDATE_SUBSCRIPTION]", error);
    // DEBUG: Return the IDs to see what failed
    return NextResponse.json({ 
        error: `Stripe Error: ${error.message} (Sub: '${subIdDebug}', Promo: '${promoIdDebug}')` 
    }, { status: 500 });
  }
}
