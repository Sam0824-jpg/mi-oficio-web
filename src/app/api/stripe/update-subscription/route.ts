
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

    // Prioritize Coupon ID (more compatible) if available, otherwise Promotion Code
    if (cId) {
        updateParams.coupon = cId;
    } else if (promoId) {
        updateParams.promotion_code = promoId;
    }

    // Update the subscription
    const subscription = await stripe.subscriptions.update(subId, updateParams);

    const latestInvoice = subscription.latest_invoice as any;
    let newClientSecret = null;
    let amountDue = 0;

    if (latestInvoice) {
        amountDue = latestInvoice.amount_due;
        if (latestInvoice.payment_intent) {
            newClientSecret = latestInvoice.payment_intent.client_secret;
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
