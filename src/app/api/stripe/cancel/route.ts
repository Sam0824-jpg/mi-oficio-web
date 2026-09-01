import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;
    const userId = authz.userId;
    
    // Find active subscription
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            subscriptions: {
                select: { status: true, stripeCustomerId: true },
            },
        },
    });

    if (!user) return new NextResponse("User not found", { status: 404 });

    const activeSub = user.subscriptions.find(s => s.status === 'active' || s.status === 'trialing');
    
    // We need the Stripe Subscription ID.
    // Our DB 'Subscription' model does NOT store subscriptionId, only stripeCustomerId.
    // So we must list subscriptions from Stripe for this customer to find the ID.
    
    if (!activeSub || !activeSub.stripeCustomerId) {
        return NextResponse.json({ error: "No active subscription found to cancel." }, { status: 400 });
    }

    let stripeSubs;
    try {
        stripeSubs = await stripe.subscriptions.list({
            customer: activeSub.stripeCustomerId,
            status: 'all', 
            limit: 10
        });
    } catch (err: any) {
        console.error("[CANCEL_ERROR] Error listing subs:", err.message);
        // If customer doesn't exist in Stripe (e.g. deleted or environment mismatch), 
        // we should consider the local subscription invalid/cancelled.
        if (err.code === 'resource_missing') {
             // Update local DB to 'cancelled' or 'inactive' to reflect reality
             // Actually, we can just return success because there's nothing to cancel in Stripe.
             return NextResponse.json({ success: true, message: "Subscription not found in Stripe, local record assumed cancelled." });
        }
        throw err; // Re-throw other errors
    }

    // Find the one that matches our known plan or just the first active one
    const targetSub = stripeSubs.data.find(s => s.status === 'active' || s.status === 'trialing');

    if (!targetSub) {
         return NextResponse.json({ error: "Stripe subscription not found." }, { status: 404 });
    }

    // Cancel at period end in Stripe
    const updatedSub = await stripe.subscriptions.update(targetSub.id, {
        cancel_at_period_end: true
    });

    // FIX #2: Actualizar la BD local inmediatamente para que la UI muestre
    // el aviso de cancelación sin depender de que llegue el webhook.
    const periodEnd = (updatedSub as any).current_period_end;
    await prisma.subscription.update({
        where: { userId },
        data: {
            cancelAtPeriodEnd: true,
            ...(periodEnd ? { currentPeriodEnd: new Date(periodEnd * 1000) } : {}),
        }
    });

    return NextResponse.json({ 
        success: true, 
        cancelAt: (updatedSub as any).cancel_at, 
        currentPeriodEnd: (updatedSub as any).current_period_end 
    });

  } catch (error: any) {
    console.error("[STRIPE_CANCEL]", error);
    return NextResponse.json({ error: "No se pudo cancelar la suscripción." }, { status: 500 });
  }
}

