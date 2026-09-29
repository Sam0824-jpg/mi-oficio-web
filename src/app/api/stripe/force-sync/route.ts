import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { stripeForceSyncBody } from "@/lib/schemas";
import { isEffectivelyPaidInvoice, paymentIntentStatus } from "@/lib/stripe-invoice";

export const dynamic = 'force-dynamic';

/**
 * EMERGENCY SYNC ROUTE
 * Forces a complete re-sync of user's subscription from Stripe
 * Applies the $0 invoice fix immediately
 */
export async function POST(req: Request) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;
    const userId = authz.userId;
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            subscriptions: {
                select: { stripeCustomerId: true },
            },
        },
    });

    if (!user) return new NextResponse("User not found", { status: 404 });

    const parsed = parseBody(stripeForceSyncBody, await req.json().catch(() => ({})));
    if (!parsed.ok) return parsed.response;
    const { subscriptionId } = parsed.data;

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
        expand: ['data.items.data.price', 'data.latest_invoice.confirmation_secret', 'data.pending_setup_intent']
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
    // Force 'active' REMOVED to allow trialing UI to show
    /*
    if (finalStatus === 'trialing') {
        finalStatus = 'active';
        console.log(`[FORCE_SYNC] Remapping 'trialing' to 'active' as per business rule.`);
    }
    */

    const inv = activeSub.latest_invoice as any;
    const setup = activeSub.pending_setup_intent as any;

    if (finalStatus === 'incomplete') {
         let inv = activeSub.latest_invoice as any;
         const setup = activeSub.pending_setup_intent as any;

         // Manual fetch if expansion failed
         if (inv && typeof inv === 'string') {
             console.log(`[FORCE_SYNC] Latest invoice is string ID (${inv}), fetching manually...`);
             try {
                 inv = await stripe.invoices.retrieve(inv, { expand: ['confirmation_secret'] });
             } catch (e) {
                 console.error("[FORCE_SYNC] Failed to fetch invoice:", e);
             }
         }

         let isEffectivelyPaid = false;

         if (inv && typeof inv === 'object') {
            console.log(`[FORCE_SYNC] Inspecting Invoice ${inv.id}: AmountDue=${inv.amount_due}, Total=${inv.total}, Status=${inv.status}`);
            
            if (isEffectivelyPaidInvoice(inv)) {
                isEffectivelyPaid = true;
                console.log(`[FORCE_SYNC] ✅ Invoice treated as paid (Due: ${inv.amount_due}, Total: ${inv.total}, Status: ${inv.status}, PI: ${paymentIntentStatus(inv)}). Forcing status to 'active'.`);
            }
         }
         
         // Case 4: Successful Setup Intent (Trial / Verification)
         if (setup && typeof setup === 'object' && setup.status === 'succeeded') {
             isEffectivelyPaid = true;
             console.log(`[FORCE_SYNC] Optimistically forcing status to 'active' due to successful SetupIntent.`);
         }

         if (isEffectivelyPaid) {
             finalStatus = 'active';
         }
    }

    // Get plan type
    const priceId = activeSub.items.data[0].price.id;
    const PRICE_MAP: Record<string, string> = {
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC!]: 'PROFESSIONAL_BASIC',
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM!]: 'PROFESSIONAL_PREMIUM',
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PLUS!]: 'MERCADITO_PLUS',
    };
    const planType = activeSub.metadata?.planType || PRICE_MAP[priceId] || 'PROFESSIONAL_BASIC';

    // Get period end
    const subAny = activeSub as any;
    const periodEnd = subAny.current_period_end 
        ? new Date(subAny.current_period_end * 1000) 
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    // FORCE UPDATE DATABASE
    // Si la suscripción de Stripe tiene trial_end, hubo trial — marcar trialUsed permanentemente
    const hadTrial = subAny.trial_end != null;
    await prisma.subscription.upsert({
        where: { userId: userId },
        update: {
            stripeCustomerId: stripeCustomerId,
            planType: planType as any,
            status: finalStatus,
            currentPeriodEnd: periodEnd,
            ...(hadTrial ? { trialUsed: true } : {}),
        },
        create: {
            userId: userId,
            stripeCustomerId: stripeCustomerId,
            planType: planType as any,
            status: finalStatus,
            currentPeriodEnd: periodEnd,
            trialUsed: hadTrial,
        },
    });

    if (finalStatus === "active" || finalStatus === "trialing") {
        await prisma.user.update({
            where: { id: userId },
            data: { role: "OWNER", onboardingComplete: true },
        });
    }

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
            has_payment_intent: !!paymentIntentStatus(inv)
        } : null
    });

  } catch (error: any) {
    console.error("[FORCE_SYNC] ERROR:", error);
    return NextResponse.json({
        success: false,
        error: "No se pudo sincronizar la suscripción."
    }, { status: 500 });
  }
}
