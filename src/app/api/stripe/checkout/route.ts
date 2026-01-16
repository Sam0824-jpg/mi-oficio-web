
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

    // 2. If not found, create new Customer in Stripe
    if (!stripeCustomerId) {
        const customer = await stripe.customers.create({
            email: sessionUser.email,
            name: sessionUser.name || undefined,
            metadata: {
                userId: userIdStr
            }
        });
        stripeCustomerId = customer.id;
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
        expand: ['latest_invoice.payment_intent'],
        // Add metadata to the SUBSCRIPTION so webhooks can find it easily
        metadata: {
            userId: userIdStr,
            planType: planType,
        },
        // 7-day free trial for Professional Basic
        trial_period_days: planType === 'PROFESSIONAL_BASIC' ? 7 : undefined,
    });

    const latestInvoice = subscription.latest_invoice as any;
    const clientSecret = latestInvoice?.payment_intent?.client_secret;

    if (!clientSecret) {
        throw new Error("Failed to generate client secret for subscription");
    }

    return NextResponse.json({ 
        subscriptionId: subscription.id, 
        clientSecret: clientSecret 
    });
  } catch (error) {
    console.error("[STRIPE_CHECKOUT]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
