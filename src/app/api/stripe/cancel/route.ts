import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const userId = parseInt(session.user.id as string);
    
    // Find active subscription
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { subscriptions: true }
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

    // Cancel at period end
    const updatedSub = await stripe.subscriptions.update(targetSub.id, {
        cancel_at_period_end: true
    });

    return NextResponse.json({ 
        success: true, 
        cancelAt: (updatedSub as any).cancel_at, 
        currentPeriodEnd: (updatedSub as any).current_period_end 
    });

  } catch (error: any) {
    console.error("[STRIPE_CANCEL]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
