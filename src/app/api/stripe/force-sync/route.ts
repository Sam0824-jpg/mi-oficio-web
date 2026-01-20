import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

/**
 * EMERGENCY SYNC ROUTE
 * Forces a complete re-sync of user's subscription from Stripe
 * Applies the $0 invoice fix immediately
 */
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

    const body = await req.json().catch(() => ({}));
    const { subscriptionId } = body;

    console.log(`[FORCE_SYNC] Starting emergency sync for user ${userId}. Specific SubID: ${subscriptionId || 'None'}`);

    // Get Stripe Customer ID
    const stripeCustomerId = user.subscriptions.find(s => s.stripeCustomerId)?.stripeCustomerId;
    
    if (!stripeCustomerId) {
        return NextResponse.json({ 
            success: false, 
            message: "No Stripe customer found" 
        });
    }

    // Fetch ALL subscriptions from Stripe
    const subscriptions = await stripe.subscriptions.list({
        customer: stripeCustomerId,
        status: 'all',
        limit: 10,
        expand: ['data.items.data.price', 'data.latest_invoice.payment_intent', 'data.pending_setup_intent']
    });

    console.log(`[FORCE_SYNC] Found ${subscriptions.data.length} subscriptions in Stripe`);

    // Find target subscription
    let activeSub;
    if (subscriptionId) {
        activeSub = subscriptions.data.find(s => s.id === subscriptionId);
        if (!activeSub) console.warn(`[FORCE_SYNC] Requested subscription ${subscriptionId} not found in Stripe list`);
    }

    // Fallback: Find the most recent active/trialing/incomplete subscription
    if (!activeSub) {
        activeSub = subscriptions.data.find(s => 
            s.status === 'active' || s.status === 'trialing' || s.status === 'incomplete'
        );
    }

    if (!activeSub) {
        return NextResponse.json({ 
            success: false, 
            message: "No active subscription found in Stripe" 
        });
    }

    console.log(`[FORCE_SYNC] Processing subscription ${activeSub.id} with status: ${activeSub.status}`);

    // Determine final status with $0 invoice fix
    // FORCE 'active' for trialing as per user request
    let finalStatus = activeSub.status;
    // FORCE 'active' for trialing as per business rule
    if (finalStatus === 'trialing') {
        finalStatus = 'active';
        console.log(`[FORCE_SYNC] Remapping 'trialing' to 'active' as per business rule.`);
    }

    const inv = activeSub.latest_invoice as any;
    const setup = activeSub.pending_setup_intent as any;

    if (activeSub.status === 'incomplete') {
        // Case 1: $0 Invoice (100% discount)
        // RELAXED CHECK: If amount is 0, we trust it effectively paid/free
        if (inv && typeof inv === 'object' && inv.amount_due === 0) {
            finalStatus = 'active';
            console.log(`[FORCE_SYNC] ✅ $0 invoice detected (Amount: ${inv.amount_due}). Forcing to ACTIVE.`);
        }
        // Case 2: Regular payment - Invoice PAID check (Most Robust)
        else if (inv && typeof inv === 'object' && (inv.status === 'paid' || inv.paid === true)) {
             finalStatus = 'active';
             console.log(`[FORCE_SYNC] ✅ Invoice is PAID. Forcing to ACTIVE.`);
        }
        // Case 3: Payment Intent Success (Fallback)
        else if (inv && typeof inv === 'object' && inv.payment_intent && typeof inv.payment_intent === 'object') {
            const piStatus = inv.payment_intent.status;
            if (piStatus === 'succeeded' || piStatus === 'processing') {
                finalStatus = 'active';
                console.log(`[FORCE_SYNC] ✅ Payment succeeded! Forcing to ACTIVE`);
            }
        }
        // Case 4: Successful Setup Intent (Trial / Verification)
        else if (setup && typeof setup === 'object') {
            const setupStatus = setup.status;
            if (setupStatus === 'succeeded') {
                finalStatus = 'active'; // Or 'trialing', but 'active' is safer for access
                console.log(`[FORCE_SYNC] ✅ SetupIntent succeeded! Forcing to ACTIVE.`);
            }
        }
    }

    // Get plan type
    const priceId = activeSub.items.data[0].price.id;
    const PRICE_MAP: Record<string, string> = {
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC!]: 'PROFESSIONAL_BASIC',
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM!]: 'PROFESSIONAL_PREMIUM',
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_BASIC!]: 'MERCADITO_BASIC',
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PREMIUM!]: 'MERCADITO_PREMIUM',
    };
    const planType = activeSub.metadata?.planType || PRICE_MAP[priceId] || 'PROFESSIONAL_BASIC';

    // Get period end
    const subAny = activeSub as any;
    const periodEnd = subAny.current_period_end 
        ? new Date(subAny.current_period_end * 1000) 
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    // FORCE UPDATE DATABASE
    await prisma.subscription.upsert({
        where: { userId: userId },
        update: {
            stripeCustomerId: stripeCustomerId,
            planType: planType as any,
            status: finalStatus,
            currentPeriodEnd: periodEnd,
        },
        create: {
            userId: userId,
            stripeCustomerId: stripeCustomerId,
            planType: planType as any,
            status: finalStatus,
            currentPeriodEnd: periodEnd,
        },
    });

    console.log(`[FORCE_SYNC] ✅ Database updated! Status: ${finalStatus}, Plan: ${planType}`);

    return NextResponse.json({ 
        success: true,
        updated: true,
        oldStatus: activeSub.status,
        newStatus: finalStatus,
        planType: planType,
        invoiceDetails: inv ? {
            amount_due: inv.amount_due,
            status: inv.status,
            has_payment_intent: !!(inv.payment_intent)
        } : null
    });

  } catch (error: any) {
    console.error("[FORCE_SYNC] ERROR:", error);
    return NextResponse.json({ 
        success: false,
        error: error.message 
    }, { status: 500 });
  }
}
