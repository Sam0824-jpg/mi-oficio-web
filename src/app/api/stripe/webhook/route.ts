
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { sendTrialEndingEmail } from "@/lib/email";
import Stripe from "stripe";

export async function POST(req: Request) {
  const body = await req.text();
  const signature = (await headers()).get("Stripe-Signature") as string;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (error: any) {
    return new NextResponse(`Webhook Error: ${error.message}`, { status: 400 });
  }

  const session = event.data.object as Stripe.Checkout.Session;

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    // Check if subscription exists (it should for embedded/old flow)
    if (session.subscription) {
        await handleSubscriptionSuccess(session.subscription as string, session.metadata?.userId, session.metadata?.planType);
    }
  } else if (event.type === "invoice.payment_succeeded") {
    const invoice = event.data.object as Stripe.Invoice;
    const subscriptionId = (invoice as any).subscription;

    if (subscriptionId) {
        // We need to fetch the subscription to get the metadata if it wasn't on the invoice
        // But usually we put metadata on subscription creation, so we can fetch it from there.
        const subscription = await stripe.subscriptions.retrieve(subscriptionId as string);
        
        // If this is the first invoice (billing_reason: subscription_create), we might need to provision.
        // OR generally just ensure the user is set up.
        // The metadata should be on the subscription object.
        const userId = subscription.metadata?.userId;
        const planType = subscription.metadata?.planType;

        if (userId && planType) {
            console.log(`[WEBHOOK] Handling invoice success for userId: ${userId}`);
            await handleSubscriptionSuccess(subscriptionId as string, userId, planType);
        } else {
             // Routine renewal or missing metadata (legacy)
             // Just update expiry
             const subAny = subscription as any;
             await prisma.subscription.updateMany({
                where: { stripeCustomerId: subAny.customer as string },
                data: {
                    status: subAny.status,
                    currentPeriodEnd: new Date(subAny.current_period_end * 1000),
                },
            });
        }
    }
   } else if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated") {
      const subscription = event.data.object as Stripe.Subscription;
      const userIdStr = subscription.metadata?.userId;
      const planTypeStr = subscription.metadata?.planType;

      if (userIdStr && planTypeStr) {
          console.log(`[WEBHOOK] Handling ${event.type} for userId: ${userIdStr}`);
          await handleSubscriptionSuccess(subscription.id, userIdStr, planTypeStr);
      } else {
          // FALLBACK: If no metadata, find user by stripeCustomerId
          const stripeCustomerId = subscription.customer as string;
          console.log(`[WEBHOOK] Metadata missing for ${event.type}. Fallback lookup for customer: ${stripeCustomerId}`);

          const dbSub = await prisma.subscription.findFirst({
              where: { stripeCustomerId },
              select: { userId: true, planType: true }
          });

          if (dbSub) {
              console.log(`[WEBHOOK] Fallback success. Found userId: ${dbSub.userId}`);
              await handleSubscriptionSuccess(subscription.id, String(dbSub.userId), dbSub.planType);
          } else {
              console.warn(`[WEBHOOK] Could not find subscription for customer ${stripeCustomerId} even with fallback.`);
          }
      }
  } else if (event.type === "invoice.payment_failed") {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId = (invoice as any).subscription;
      
      console.log(`[WEBHOOK] Invoice payment failed for subscription: ${subscriptionId}`);

      if (subscriptionId) {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId as string);
          if (subscription) {
               // Update DB to reflect failure (past_due usually)
              const stripeCustomerId = subscription.customer as string;
              
              await prisma.subscription.updateMany({
                  where: { stripeCustomerId },
                  data: {
                      status: subscription.status, // e.g., 'past_due' or 'unpaid'
                      currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
                  }
              });
          }
      }
  } else if (event.type === "customer.subscription.trial_will_end") {
      // Sent 3 days before trial ends
      const subscription = event.data.object as Stripe.Subscription;
      const stripeCustomerId = subscription.customer as string;
      
      console.log(`[WEBHOOK] Trial will end for customer: ${stripeCustomerId}`);

      // TODO: Implement user notification logic here
      // 1. Fetch user email from DB using stripeCustomerId
      // 2. Send email via Resend asking to "Keep" or "Cancel/Downgrade"
      
      const dbSub = await prisma.subscription.findFirst({
        where: { stripeCustomerId },
        include: { user: true }
      });

      if (dbSub?.user?.email) {
          console.log(`[WEBHOOK] Sending trial ending email to: ${dbSub.user.email}`);
          
          const trialEndTimestamp = subscription.trial_end;
          const trialEndDate = trialEndTimestamp ? new Date(trialEndTimestamp * 1000) : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // Fallback to +3 days if missing

          // Send notification
          try {
            await sendTrialEndingEmail(dbSub.user.email, dbSub.user.name || 'Usuario', trialEndDate);
          } catch (emailErr) {
            console.error("[WEBHOOK] Failed to send email:", emailErr);
          }
      }
  } else if (event.type === "customer.subscription.deleted") {
      const subscription = event.data.object as Stripe.Subscription;
      
      // Update DB to free/canceled
       const dbSub = await prisma.subscription.findFirst({
           where: { stripeCustomerId: subscription.customer as string }
       });
       
       if (dbSub) {
           await prisma.subscription.update({
               where: { id: dbSub.id },
               data: {
                   status: 'canceled',
                   planType: dbSub.planType.startsWith('MERCADITO') ? 'MERCADITO_FREE' : 'PROFESSIONAL_FREE',
                   // FIX #6: Resetear campos de cancelación para que la UI quede limpia
                   cancelAtPeriodEnd: false,
                   currentPeriodEnd: null,
               }
           });
           
           // Revert Oficio Perks
           await prisma.oficio.updateMany({
               where: { ownerId: dbSub.userId },
               data: {
                   verified: false,
                   priority: 0
               } as any
           });
       }
  }

  return new NextResponse(null, { status: 200 });
}

// Helper to centralize provisioning logic
async function handleSubscriptionSuccess(subscriptionId: string, userIdStr: string | undefined, planType: string | undefined) {
    if (!userIdStr) {
        console.log(`[WEBHOOK] No user ID provided for subscription ${subscriptionId}, skipping provision.`);
        return;
    }

    const subscription = await stripe.subscriptions.retrieve(subscriptionId, {
        expand: ['latest_invoice.payment_intent', 'pending_setup_intent']
    });
    console.log(`[WEBHOOK] metadata:`, { userIdStr, planType });
    console.log(`[WEBHOOK] subscription status: ${subscription.status}`);

    const userId = parseInt(userIdStr);

    console.log(`[WEBHOOK] Updating subscription for userId: ${userId}, plan: ${planType}`);

    // Safe parsing for fields that might be missing or differently named
    const subAny = subscription as any;
    const periodEnd = subAny.current_period_end || subAny.currentPeriodEnd; 
    const expiryDate = periodEnd ? new Date(periodEnd * 1000) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); 

    // OPTIMISTIC STATUS OVERRIDE
    // If payment just succeeded (invoice exists + PI is valid), treat as active even if sub status lags
    // ALSO: If invoice has $0 amount_due (100% discount), no PaymentIntent exists, but should be active
    let finalStatus = subAny.status;
    
    // REMOVED: Do not force 'trialing' to 'active'. 
    // We want to preserve checking 'trialing' in the frontend to show the "Free Trial" banner/countdowns.
    // The visual display text can still be "Activo", but the underlying status should remain 'trialing'.
    /* 
    if (finalStatus === 'trialing') {
        finalStatus = 'active';
        console.log(`[WEBHOOK] Remapping 'trialing' to 'active'.`);
    }
    */

    if (finalStatus === 'incomplete') {
         let inv = subAny.latest_invoice;
         const setup = subAny.pending_setup_intent;

         // Manual fetch if expansion failed
         if (inv && typeof inv === 'string') {
             console.log(`[WEBHOOK] Latest invoice is string ID (${inv}), fetching manually...`);
             try {
                 inv = await stripe.invoices.retrieve(inv, { expand: ['payment_intent'] });
             } catch (e) {
                 console.error("[WEBHOOK] Failed to fetch invoice:", e);
             }
         }

         let isEffectivelyPaid = false;

         if (inv && typeof inv === 'object') {
            console.log(`[WEBHOOK] Inspecting Invoice ${inv.id}: AmountDue=${inv.amount_due}, Total=${inv.total}, Status=${inv.status}, Paid=${inv.paid}`);

            // Case 1: $0 Invoice / 100% Discount
            // We check amount_due OR total to be safe. If status is paid, we trust it.
            if (inv.amount_due === 0 || inv.total === 0) {
                isEffectivelyPaid = true;
                console.log(`[WEBHOOK] ✅ $0 invoice detected (Due: ${inv.amount_due}, Total: ${inv.total}). Forcing status to 'active'.`);
            }
            // Case 2: Explicitly PAID stats
            else if (inv.status === 'paid' || inv.paid === true) {
                 isEffectivelyPaid = true;
                 console.log(`[WEBHOOK] ✅ Invoice is strictly PAID. Forcing to ACTIVE.`);
            }
            // Case 3: PaymentIntent check
            else if (inv.payment_intent && typeof inv.payment_intent === 'object') {
                const piStatus = (inv.payment_intent as any).status;
                if (piStatus === 'succeeded' || piStatus === 'processing') {
                    isEffectivelyPaid = true;
                    console.log(`[WEBHOOK] Optimistically forcing status to 'active' due to successful payment (PI: ${piStatus})`);
                }
            }
         }
         
         // Case 4: Successful Setup Intent (Trial / Verification)
         if (setup && typeof setup === 'object' && setup.status === 'succeeded') {
             isEffectivelyPaid = true;
             console.log(`[WEBHOOK] Optimistically forcing status to 'active' due to successful SetupIntent.`);
         }

         if (isEffectivelyPaid) {
             finalStatus = 'active';
         }
    }

    // Downgrade Logic: If status is canceled or unpaid, switch plan to FREE
    if (finalStatus === 'canceled' || finalStatus === 'unpaid') {
        const isMercadito = planType?.includes('MERCADITO') || false;
        planType = isMercadito ? 'MERCADITO_FREE' : 'PROFESSIONAL_FREE';
        console.log(`[WEBHOOK] Status is ${finalStatus}. Downgrading plan to: ${planType}`);
    }

    // PROTECTION AGAINST INCOMPLETE OVERWRITES
    // If we receive an 'incomplete' subscription (e.g. from an abandoned checkout session),
    // and the user ALREADY has a valid subscription (active, past_due, trialing, etc.),
    // we MUST NOT overwrite the valid one with the incomplete one.
    if (finalStatus === 'incomplete') {
         const existingSub = await prisma.subscription.findUnique({
             where: { userId: userId }
         });

         if (existingSub) {
             const validStatuses = ['active', 'trialing', 'past_due', 'canceled', 'unpaid'];
             // Note: 'canceled' and 'unpaid' are technically "valid" history we might want to keep over a random 'incomplete'
             // unless the user is explicitly starting a new flow. But usually 'incomplete' is trash until paid.
             
             if (validStatuses.includes(existingSub.status)) {
                 console.log(`[WEBHOOK] Ignoring 'incomplete' update because user ${userId} has existing '${existingSub.status}' subscription.`);
                 return; // EXIT EARLY - Do not upsert
             }
         }
    }

    try {
        // Upsert Subscription
        const sub = await prisma.subscription.upsert({
          where: {
            userId: userId,
          },
          update: {
            stripeCustomerId: subAny.customer as string,
            planType: (planType || 'PROFESSIONAL_BASIC') as any, // Fallback and cast
            status: finalStatus,
            currentPeriodEnd: expiryDate,
            cancelAtPeriodEnd: subAny.cancel_at_period_end || false,
          } as any,
          create: {
            userId: userId,
            stripeCustomerId: subAny.customer as string,
            planType: (planType || 'PROFESSIONAL_BASIC') as any,
            status: finalStatus,
            currentPeriodEnd: expiryDate,
            cancelAtPeriodEnd: subAny.cancel_at_period_end || false,
          } as any,
        });
        console.log(`[WEBHOOK] Subscription upserted:`, sub);

        // Update User/Oficio Verification/Priority based on Plan
        const planStr = String(planType);
        const priorityLevel = (planStr.includes('PREMIUM')) ? 2 : (planStr.includes('BASIC') ? 1 : 0);

        // Update all oficios owned by user
        const updateResult = await prisma.oficio.updateMany({
            where: { ownerId: userId },
            data: {
                priority: priorityLevel
            } as any
        });
        console.log(`[WEBHOOK] Oficios updated:`, updateResult);

        // Update User Role to OWNER (since they have a subscription)
        await prisma.user.update({
            where: { id: userId },
            data: { role: 'OWNER' }
        });
        console.log(`[WEBHOOK] User role updated to: OWNER`);
        
    } catch (dbError) {
        console.error("[WEBHOOK] Database Error:", dbError);
    }
}
