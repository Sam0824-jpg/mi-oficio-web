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

    // 1. Find Stripe Customer(s)
    let customersToCheck: string[] = [];
    
    // First, check if we have a stored ID
    const storedStripeCustomerId = user.subscriptions.find(s => s.stripeCustomerId)?.stripeCustomerId;
    if (storedStripeCustomerId) {
        customersToCheck.push(storedStripeCustomerId);
    }

    // Always fetch by email to find potential new customers (e.g. created by fresh checkout)
    const customers = await stripe.customers.list({ email: user.email, limit: 10 });
    customers.data.forEach(c => {
        if (!customersToCheck.includes(c.id)) {
            customersToCheck.push(c.id);
        }
    });

    if (customersToCheck.length === 0) {
        return NextResponse.json({ message: "No stripe customer found" });
    }

    // 2. Scan all candidates for ALL ACTIVE subscriptions
    let activeSubsFound: { sub: any, customerId: string }[] = [];

    console.log(`[STRIPE_SYNC] Scanning ${customersToCheck.length} customers for email ${user.email}...`);

    for (const customerId of customersToCheck) {
        const subscriptions = await stripe.subscriptions.list({
            customer: customerId,
            status: 'all', 
            limit: 5, // Check recent subs
            expand: ['data.items.data.price']
        });

        // Collect all active/trialing
        const matches = subscriptions.data.filter(sub => sub.status === 'active' || sub.status === 'trialing');
        for (const match of matches) {
            activeSubsFound.push({ sub: match, customerId: customerId });
        }
    }

    if (activeSubsFound.length === 0) {
       console.log(`[STRIPE_SYNC] No active/trialing subscription found for user ${user.email} across ${customersToCheck.length} customers.`);
        return NextResponse.json({ message: "No active or trialing subscription found in Stripe" });
    }

    // Sort by Priority
    const PRICE_MAP: Record<string, string> = {
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC!]: 'PROFESSIONAL_BASIC',
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM!]: 'PROFESSIONAL_PREMIUM',
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_BASIC!]: 'MERCADITO_BASIC',
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PREMIUM!]: 'MERCADITO_PREMIUM',
    };

    // Helper to get plan type from sub
    const getPlanType = (sub: any) => {
        if (sub.metadata?.planType) return sub.metadata.planType;
        const priceId = sub.items.data[0].price.id;
        return PRICE_MAP[priceId] || 'PROFESSIONAL_FREE';
    };

    // Define priority locally or import. Importing locally since we are in API scope.
    const PLAN_PRIORITY_LOCAL: Record<string, number> = {
        'MERCADITO_PREMIUM': 50,
        'PROFESSIONAL_PREMIUM': 40,
        'MERCADITO_BASIC': 30,
        'PROFESSIONAL_BASIC': 20,
        'MERCADITO_FREE': 10,
        'PROFESSIONAL_FREE': 0,
    };

    activeSubsFound.sort((a, b) => {
        const planA = getPlanType(a.sub);
        const planB = getPlanType(b.sub);
        const priorityA = PLAN_PRIORITY_LOCAL[planA] || 0;
        const priorityB = PLAN_PRIORITY_LOCAL[planB] || 0;
        return priorityB - priorityA; // Descending
    });

    const winner = activeSubsFound[0];
    const activeSub = winner.sub;
    const stripeCustomerId = winner.customerId;
    
    console.log(`[STRIPE_SYNC] Selected Winner Sub: ${activeSub.id} (${getPlanType(activeSub)}) out of ${activeSubsFound.length} candidates.`);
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

    // Determine Period End safely
    const subAny = activeSub as any;
    const timestamp = subAny.current_period_end ?? subAny.trial_end ?? subAny.currentPeriodEnd; // Handle snake, camel, or trial
    const periodEnd = timestamp ? new Date(timestamp * 1000) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // Fallback +30d

    // 4. Update Database
    console.log("[STRIPE_SYNC] Upserting subscription:", { userId, planType, status: activeSub.status, periodEnd });
     await prisma.subscription.upsert({
      where: {
        userId: userId,
      },
      update: {
        stripeCustomerId: stripeCustomerId,
        planType: planType,
        status: activeSub.status,
        currentPeriodEnd: periodEnd,
      },
      create: {
        userId: userId,
        stripeCustomerId: stripeCustomerId,
        planType: planType,
        status: activeSub.status,
        currentPeriodEnd: periodEnd,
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
    return new NextResponse(JSON.stringify({ error: (error as Error).message, stack: (error as Error).stack }), { status: 500 });
  }
}
