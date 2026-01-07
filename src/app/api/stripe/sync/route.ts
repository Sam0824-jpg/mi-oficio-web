
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { SubscriptionPlan } from "@prisma/client";

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const userId = parseInt(session.user.id as string);
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { subscriptions: true }
    });

    if (!user) return new NextResponse("User not found", { status: 404 });

    // 1. Find Stripe Customer
    let stripeCustomerId = user.subscriptions.find(s => s.stripeCustomerId)?.stripeCustomerId;

    if (!stripeCustomerId) {
        const customers = await stripe.customers.list({ email: user.email, limit: 1 });
        if (customers.data.length > 0) {
            stripeCustomerId = customers.data[0].id;
        }
    }

    if (!stripeCustomerId) {
        return NextResponse.json({ message: "No stripe customer found" });
    }

    // 2. List Active Subscriptions
    const subscriptions = await stripe.subscriptions.list({
        customer: stripeCustomerId,
        status: 'active',
        limit: 1,
        expand: ['data.items.data.price']
    });

    if (subscriptions.data.length === 0) {
        // No active subscription found in Stripe. 
        // Should we cancel local subscription if it exists? 
        // For safety, maybe not automatically, or yes? 
        // Let's just return.
        return NextResponse.json({ message: "No active subscription found in Stripe" });
    }

    const activeSub = subscriptions.data[0];
    const priceId = activeSub.items.data[0].price.id;

    // 3. Map Price ID to Plan Type
    let planType: SubscriptionPlan | null = null;
    
    // Check Metadata first (if we fix checkout later)
    if (activeSub.metadata?.planType) {
        planType = activeSub.metadata.planType as SubscriptionPlan;
    } else {
        // Fallback: Map by Price ID
        const PRICE_MAP: Record<string, SubscriptionPlan> = {
            [process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC!]: 'PROFESSIONAL_BASIC',
            [process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM!]: 'PROFESSIONAL_PREMIUM',
            [process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_BASIC!]: 'MERCADITO_BASIC',
            [process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PREMIUM!]: 'MERCADITO_PREMIUM',
        };
        planType = PRICE_MAP[priceId];
    }

    if (!planType) {
        console.error("Unknown price ID or missing metadata:", priceId);
        return NextResponse.json({ error: "Unknown plan configuration" }, { status: 400 });
    }

    // 4. Update Database
     await prisma.subscription.upsert({
      where: {
        userId: userId,
      },
      update: {
        stripeCustomerId: stripeCustomerId,
        planType: planType,
        status: activeSub.status,
        currentPeriodEnd: new Date((activeSub as any).current_period_end * 1000),
      },
      create: {
        userId: userId,
        stripeCustomerId: stripeCustomerId,
        planType: planType,
        status: activeSub.status,
        currentPeriodEnd: new Date((activeSub as any).current_period_end * 1000),
      },
    });

    // 5. Update Oficio Perks
    const isPremium = planType === 'PROFESSIONAL_PREMIUM' || planType === 'MERCADITO_PREMIUM';
    const priorityLevel = (planType.includes('PREMIUM')) ? 2 : (planType.includes('BASIC') ? 1 : 0);

    await prisma.oficio.updateMany({
        where: { ownerId: userId },
        data: {
            verified: isPremium,
            priority: priorityLevel
        }
    });

    return NextResponse.json({ success: true, plan: planType });

  } catch (error) {
    console.error("[STRIPE_SYNC]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
