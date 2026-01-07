
import { NextResponse } from "next/server";
import { auth } from "@/auth"; // Validate your auth import path
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma"; // Validate your prisma import path
import { SubscriptionPlan } from "@prisma/client";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { priceId, planType } = await req.json();

    if (!priceId || !planType) {
      return new NextResponse("Missing priceId or planType", { status: 400 });
    }

    const userId = parseInt(session.user.id as string);

    // 1. Get or Create Stripe Customer
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { subscriptions: true }
    });

    if (!user) {
        return new NextResponse("User not found", { status: 404 });
    }

    // Check for existing active subscription (basic check)
    // You might want to allow upgrading, which Stripe handles, but simplistically prevent double subs
    const activeSub = user.subscriptions.find(sub => sub.status === 'active');
    
    // Manage Customer ID
    let stripeCustomerId = activeSub?.stripeCustomerId;

    // If no customer ID on sub, check if we stored it elsewhere or create new one?
    // Ideally user model should have stripeCustomerId, but schema has it on Subscription model.
    // Let's create a new customer if we don't have one connected to a sub, OR store it on User for simpler retrieval.
    // Schema check: `stripeCustomerId` is on `Subscription`.
    // It's better to reuse customer if possible.
    
    // For MVP: Create new customer if checking out for the first time? 
    // Or search Stripe by email.
    if (!stripeCustomerId) {
        const existingCustomers = await stripe.customers.list({ email: user.email, limit: 1 });
        if (existingCustomers.data.length > 0) {
            stripeCustomerId = existingCustomers.data[0].id;
        } else {
            const customer = await stripe.customers.create({
                email: user.email,
                name: user.name,
                metadata: {
                    userId: userId.toString(),
                }
            });
            stripeCustomerId = customer.id;
        }
    }

    // 2. Create Checkout Session
    const checkoutSession = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      metadata: {
        userId: userId.toString(),
        planType: planType, // Pass the enum value (e.g., 'PROFESSIONAL_BASIC')
      },
      subscription_data: {
        metadata: {
            userId: userId.toString(),
            planType: planType,
        }
      },
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/profile?success=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/profile?canceled=true`,
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error) {
    console.error("[STRIPE_CHECKOUT]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
