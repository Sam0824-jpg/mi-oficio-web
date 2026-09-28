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
        select: {
            id: true,
            email: true,
            subscriptions: {
                select: { stripeCustomerId: true },
            },
        },
    });

    if (!user) return new NextResponse("User not found", { status: 404 });

    // 1. Find Stripe Customer(s)
    let customersToCheck: string[] = [];

    const PRICE_MAP: Record<string, string> = {
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC!]: 'PROFESSIONAL_BASIC',
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM!]: 'PROFESSIONAL_PREMIUM',
        [process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PLUS!]: 'MERCADITO_PLUS',
    };

    const getPlanType = (sub: any) => {
        if (sub.metadata?.planType) return sub.metadata.planType;
        const priceId = sub.items.data[0].price.id;
        return PRICE_MAP[priceId] || 'PROFESSIONAL_FREE';
    };

     const PLAN_PRIORITY_LOCAL: Record<string, number> = {
        'MERCADITO_PLUS': 50,
        'PROFESSIONAL_PREMIUM': 40,
        'MERCADITO_PREMIUM': 50,    // Deprecated
        'MERCADITO_BASIC': 10,      // Deprecated
        'PROFESSIONAL_BASIC': 20,
        'MERCADITO_FREE': 10,
        'PROFESSIONAL_FREE': 0,
    };
    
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

    console.log(`[STRIPE_SYNC] Scanning ${customersToCheck.length} customers for user ${user.id}...`);

    for (const customerId of customersToCheck) {
        const subscriptions = await stripe.subscriptions.list({
            customer: customerId,
            status: 'all', 
            limit: 100, // Check deeper history to avoid missing the active one among many incomplete tries
            expand: ['data.items.data.price', 'data.latest_invoice.payment_intent']
        });

        // Collect all active/trialing
        for (const sub of subscriptions.data) {
             const resolvedPlan = getPlanType(sub);
             console.log(`[STRIPE_SYNC] Checked sub ${sub.id}: Status=${sub.status}, Plan=${resolvedPlan}, Price=${sub.items.data[0].price.id}`);
             
             if (sub.status === 'active' || sub.status === 'trialing' || sub.status === 'incomplete') {
                 activeSubsFound.push({ sub: sub, customerId: customerId });
             }
        }
    }

    if (activeSubsFound.length === 0) {
       console.log(`[STRIPE_SYNC] No active/trialing subscription found for user ${user.id} across ${customersToCheck.length} customers.`);
        return NextResponse.json({ message: "No active or trialing subscription found in Stripe" });
    }

    activeSubsFound.sort((a, b) => {
        const planA = getPlanType(a.sub);
        const planB = getPlanType(b.sub);
        const priorityA = PLAN_PRIORITY_LOCAL[planA] || 0;
        const priorityB = PLAN_PRIORITY_LOCAL[planB] || 0;
        
        // 1. Plan Priority
        if (priorityA !== priorityB) {
            return priorityB - priorityA; // Higher priority first
        }

        // 2. Status Priority (Active/Trialing > Incomplete)
        const getStatusScore = (sub: any) => {
             const s = sub.status;
             if (s === 'active' || s === 'trialing') return 10;
             
             // OPTIMISTIC CHECK: If incomplete but payment is SUCCEEDED/PROCESSING, treat as effectively active
             // ALSO: If invoice is $0 (100% discount), no PaymentIntent exists, but should be active
             if (s === 'incomplete') {
                 const inv = sub.latest_invoice as any;
                 const setup = sub.pending_setup_intent as any;
                 
                 // Check for effective success
                 if (inv && typeof inv === 'object') {
                    if (inv.amount_due === 0 || inv.total === 0 || inv.status === 'paid' || inv.paid === true) return 9;
                    
                    if (inv.payment_intent && typeof inv.payment_intent === 'object') {
                        const piStatus = inv.payment_intent.status;
                        if (piStatus === 'succeeded' || piStatus === 'processing') return 9;
                    }
                 }
                 
                 if (setup && typeof setup === 'object' && setup.status === 'succeeded') return 9;
                 
                 return 5;
             }
             return 0;
        };
        const statusA = getStatusScore(a.sub);
        const statusB = getStatusScore(b.sub);
        if (statusA !== statusB) {
            return statusB - statusA; // Higher status score first
        }

        // 3. Date Priority (Newest first)
        // Ensure we are comparing numbers correctly
        return (b.sub.created || 0) - (a.sub.created || 0);
    });

    const winner = activeSubsFound[0];
    let activeSub = winner.sub;
    const stripeCustomerId = winner.customerId;
    
    // OPTIMISTIC VALIDATION FOR LOOP SKIPPING
    let isOptimisticallyActive = false;
    if (activeSub.status === 'incomplete') {
         const inv = activeSub.latest_invoice as any;
         if (inv && typeof inv === 'object') {
            // Case 1: $0 Invoice (100% discount)
            if (inv.amount_due === 0) {
                isOptimisticallyActive = true;
            }
            // Case 2: Regular payment check
            else if (inv.payment_intent && typeof inv.payment_intent === 'object') {
                const piStatus = inv.payment_intent.status;
                if (piStatus === 'succeeded' || piStatus === 'processing') {
                    isOptimisticallyActive = true;
                }
            }
         }
    }

    // RETRY LOGIC: If status is 'incomplete' AND NOT optimistically resolved, wait and re-fetch to allow Stripe to process
    if (activeSub.status === 'incomplete' && !isOptimisticallyActive) {
        console.log(`[STRIPE_SYNC] Subscription ${activeSub.id} is incomplete. Retrying fetch to check for updates...`);
        for (let i = 0; i < 3; i++) {
            await new Promise(r => setTimeout(r, 1500)); // Wait 1.5s
            // ... (rest of loop logic is unchanged, just showing context) ...
            const refreshedSub = await stripe.subscriptions.retrieve(activeSub.id, {
                 expand: ['items.data.price', 'latest_invoice.payment_intent']
            });
            console.log(`[STRIPE_SYNC] Retry ${i+1}: Status is ${refreshedSub.status}`);
            if (refreshedSub.status === 'active' || refreshedSub.status === 'trialing') {
                activeSub = refreshedSub; 
                break;
            } else {
                 activeSub = refreshedSub; 
            }
        }
    } else {
        // Even if not incomplete loop, ensure we have the invoice details
         activeSub = await stripe.subscriptions.retrieve(activeSub.id, {
             expand: ['items.data.price', 'latest_invoice.payment_intent']
        });
    }

    console.log(`[STRIPE_SYNC] Final Winner Sub: ${activeSub.id} (${getPlanType(activeSub)}) Status: ${activeSub.status}`);
    const priceId = activeSub.items.data[0].price.id;

    // 3. Map Price ID to Plan Type (Resolved earlier, re-using for safety)
    let planType = getPlanType(activeSub);

    if (!planType) {
        console.error("Unknown price ID or missing metadata:", priceId);
        return NextResponse.json({ error: "Unknown plan configuration" }, { status: 400 });
    }

    // Determine Period End safely
    const subAny = activeSub as any;
    const timestamp = subAny.current_period_end ?? subAny.trial_end ?? subAny.currentPeriodEnd; 
    const periodEnd = timestamp ? new Date(timestamp * 1000) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); 

    // FINAL OPTIMISTIC OVERRIDE for DB and Response
    // If we determined it's effectively active via PaymentIntent OR $0 invoice, we force status='active' for the DB and UI
    // FINAL OPTIMISTIC OVERRIDE for DB and Response
    // If we determined it's effectively active via PaymentIntent OR $0 invoice, we force status='active' for the DB and UI
    let finalStatus = activeSub.status;
    
    // Force 'active' REMOVED to allow trialing UI to show
    /*
    if (finalStatus === 'trialing') {
        finalStatus = 'active';
        console.log(`[STRIPE_SYNC] Remapping 'trialing' to 'active' as per business rule.`);
    }
    */

    if (activeSub.status === 'incomplete') {
         let inv = subAny.latest_invoice;
         const setup = subAny.pending_setup_intent;

         // Manual fetch if expansion failed
         if (inv && typeof inv === 'string') {
             console.log(`[STRIPE_SYNC] Latest invoice is string ID (${inv}), fetching manually...`);
             try {
                 inv = await stripe.invoices.retrieve(inv, { expand: ['payment_intent'] });
             } catch (e) {
                 console.error("[STRIPE_SYNC] Failed to fetch invoice:", e);
             }
         }

         let isEffectivelyPaid = false;

         if (inv && typeof inv === 'object') {
            console.log(`[STRIPE_SYNC] Inspecting Invoice ${inv.id}: AmountDue=${inv.amount_due}, Total=${inv.total}, Status=${inv.status}, Paid=${inv.paid}`);
            
            // Case 1: $0 Invoice / 100% Discount
            if (inv.amount_due === 0 || inv.total === 0) {
                isEffectivelyPaid = true;
                console.log(`[STRIPE_SYNC] ✅ $0 invoice detected (Due: ${inv.amount_due}, Total: ${inv.total}). Forcing status to 'active'.`);
            }
            // Case 2: Explicitly PAID stats
            else if (inv.status === 'paid' || inv.paid === true) {
                 isEffectivelyPaid = true;
                 console.log(`[STRIPE_SYNC] ✅ Invoice is strictly PAID. Forcing to ACTIVE.`);
            }
            // Case 3: PaymentIntent check
            else if (inv.payment_intent && typeof inv.payment_intent === 'object') {
                const piStatus = (inv.payment_intent as any).status;
                if (piStatus === 'succeeded' || piStatus === 'processing') {
                    isEffectivelyPaid = true;
                    console.log(`[STRIPE_SYNC] Optimistically forcing status to 'active' due to successful payment (PI: ${piStatus})`);
                }
            }
         }
         
         // Case 4: Successful Setup Intent (Trial / Verification)
         if (setup && typeof setup === 'object' && setup.status === 'succeeded') {
             isEffectivelyPaid = true;
             console.log(`[STRIPE_SYNC] Optimistically forcing status to 'active' due to successful SetupIntent.`);
         }

         if (isEffectivelyPaid) {
             finalStatus = 'active';
         }
    }

    // 4. Update Database
    console.log("[STRIPE_SYNC] Upserting subscription:", { userId, planType, status: finalStatus, periodEnd });
     await prisma.subscription.upsert({
      where: {
        userId: userId,
      },
      update: {
        stripeCustomerId: stripeCustomerId,
        planType: planType,
        status: finalStatus,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: (activeSub as any).cancel_at_period_end ?? false,
        // Limpiar periodo de gracia al sincronizar exitosamente
        graceDeadline: null,
        graceNotified: false,
      } as any,
      create: {
        userId: userId,
        stripeCustomerId: stripeCustomerId,
        planType: planType,
        status: finalStatus,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: (activeSub as any).cancel_at_period_end ?? false,
      },
    });

    console.log("[STRIPE_SYNC] Subscription upserted.");

    // 5. Update Oficio Perks
    const priorityLevel = (planType.includes('PREMIUM')) ? 2 : (planType.includes('BASIC') ? 1 : 0);

    await prisma.oficio.updateMany({
        where: { ownerId: userId },
        data: {
            priority: priorityLevel
        } as any
    });

    // Solo se cierra el alta profesional si el cobro o la prueba ya están vivos.
    // Un incomplete no debe convertir al usuario en OWNER ni en cliente.
    if (finalStatus === "active" || finalStatus === "trialing") {
        await prisma.user.update({
            where: { id: userId },
            data: { role: "OWNER", onboardingComplete: true },
        });
        console.log("[STRIPE_SYNC] User role/perks updated.");
    }

    const invoice = subAny.latest_invoice as any;
    let paymentIntentStatus = undefined;
    let debugReason = "N/A";

    if (activeSub.status === 'incomplete') {
        if (!invoice) {
            debugReason = "Invoice missing on subscription";
        } else if (typeof invoice === 'string') {
            debugReason = "Invoice ID only (Expand failed)";
        } else {
            // Invoice is object
            const pi = invoice.payment_intent;
            if (!pi) {
                debugReason = `Invoice ${invoice.status}, No PaymentIntent attached`;
            } else if (typeof pi === 'string') {
                debugReason = `Invoice ${invoice.status}, PI ID only (Expand failed)`;
                paymentIntentStatus = 'unknown';
            } else {
                paymentIntentStatus = pi.status;
                debugReason = `Invoice ${invoice.status}, PI ${pi.status}`;
            }
        }
    }

    return NextResponse.json({ 
        success: true, 
        plan: planType, 
        status: finalStatus,
        paymentStatus: paymentIntentStatus,
        debugReason: debugReason
    });

  } catch (error) {
    console.error("[STRIPE_SYNC] CRITICAL ERROR:", error);
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}
