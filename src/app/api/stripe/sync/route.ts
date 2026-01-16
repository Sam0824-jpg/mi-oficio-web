import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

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
        status: 'all', // Fetch all to include 'trialing'
        limit: 10,
        expand: ['data.items.data.price']
    });

    const activeSub = subscriptions.data.find(sub => sub.status === 'active' || sub.status === 'trialing');

    if (!activeSub) {
        return NextResponse.json({ message: "No active or trialing subscription found in Stripe" });
    }

    const priceId = activeSub.items.data[0].price.id;

    // 3. Map Price ID to Plan Type
    let planType: any = null;
    
    // Check Metadata first
    if (activeSub.metadata?.planType) {
        planType = activeSub.metadata.planType;
    } else {
        // Fallback: Map by Price ID
        const PRICE_MAP: Record<string, string> = {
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
    console.log("[STRIPE_SYNC] Upserting subscription:", { userId, planType, status: activeSub.status });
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

    console.log("[STRIPE_SYNC] Subscription upserted.");

    // 5. Update Oficio Perks
    // const isPremium = planType === 'PROFESSIONAL_PREMIUM' || planType === 'MERCADITO_PREMIUM'; // DEPRECATED
    const priorityLevel = (planType.includes('PREMIUM')) ? 2 : (planType.includes('BASIC') ? 1 : 0);

    await prisma.oficio.updateMany({
        where: { ownerId: userId },
        data: {
            // verified: isPremium, // REMOVED
            priority: priorityLevel
        } as any
    });

    // Update User Role to OWNER (consistent with webhook)
    await prisma.user.update({
        where: { id: userId },
        data: { role: 'OWNER' }
    });
    console.log("[STRIPE_SYNC] User role/perks updated.");

    return NextResponse.json({ success: true, plan: planType });

  } catch (error) {
    console.error("[STRIPE_SYNC] CRITICAL ERROR:", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
