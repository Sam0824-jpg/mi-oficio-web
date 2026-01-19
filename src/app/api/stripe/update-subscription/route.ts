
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

    const { subscriptionId, promotionCodeId } = await req.json();
    subIdDebug = subscriptionId;
    promoIdDebug = promotionCodeId;

    console.log(`[UPDATE_SUBSCRIPTION] Updating sub: ${subscriptionId} with promo: ${promotionCodeId}`);

    if (!subscriptionId || !promotionCodeId) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    const subId = subscriptionId.trim();
    const promoId = promotionCodeId.trim();

    // Update the subscription
    const subscription = await stripe.subscriptions.update(subId, {
      promotion_code: promoId,
      expand: ['latest_invoice.payment_intent']
    } as any);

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
