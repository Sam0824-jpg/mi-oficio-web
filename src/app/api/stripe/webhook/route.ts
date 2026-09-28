import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { sendTrialEndingEmail, sendGracePeriodEmail, sendSubscriptionDowngradedEmail } from "@/lib/email";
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

  try {
    await prisma.processedStripeEvent.create({
      data: { id: event.id, type: event.type },
    });
  } catch (claimError: unknown) {
    const code = typeof claimError === "object" && claimError && "code" in claimError
      ? (claimError as { code: string }).code
      : "";
    if (code === "P2002") {
      return new NextResponse(null, { status: 200 });
    }
    console.error("[WEBHOOK] Failed to claim event:", claimError);
    return new NextResponse("Webhook handler failed", { status: 500 });
  }

  try {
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
              const stripeCustomerId = subscription.customer as string;
              const graceDeadline = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

              // Find the DB subscription
              const dbSub = await prisma.subscription.findFirst({
                  where: { stripeCustomerId },
                  select: {
                    id: true,
                    userId: true,
                    planType: true,
                    graceDeadline: true,
                    graceNotified: true,
                    user: { select: { email: true, name: true } },
                  },
              });

              if (dbSub) {
                  // Validar y actualizar graceNotified en una transacción atómica para evitar race conditions
                  const result = await prisma.$transaction(async (tx) => {
                      const currentSub = await tx.subscription.findUnique({
                          where: { id: dbSub.id },
                          select: { graceNotified: true, graceDeadline: true }
                      });
                      
                      const alreadyInGrace = (currentSub as any).graceNotified;

                      const updated = await (tx.subscription as any).update({
                          where: { id: dbSub.id },
                          data: {
                              status: subscription.status,
                              currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
                              graceDeadline: alreadyInGrace ? (currentSub as any).graceDeadline : graceDeadline,
                              graceNotified: true,
                          }
                      });
                      return { updated, alreadyInGrace };
                  });

                  // Enviar email + notificación solo si no se había enviado antes (determinado atómicamente)
                  if (!result.alreadyInGrace && dbSub.user) {
                      const planName = dbSub.planType.includes('PREMIUM') || dbSub.planType.includes('PLUS')
                          ? (dbSub.planType.includes('MERCADITO') ? 'Mercadito Plus' : 'Profesional Premium')
                          : (dbSub.planType.includes('MERCADITO') ? 'Mercadito Plus' : 'Profesional Básico');

                      const isPremiumOrPlus = dbSub.planType.includes('PREMIUM') || dbSub.planType.includes('PLUS');
                      const isMercadito = dbSub.planType.includes('MERCADITO');

                      const benefitLines = isMercadito
                          ? isPremiumOrPlus
                              ? [
                                  '✅ Perfil Verificado (Palomita Azul)',
                                  '✅ Prioridad en publicaciones',
                                  '✅ Publicaciones ilimitadas',
                                  '✅ Imágenes ilimitadas por publicación',
                                  '✅ Galería de perfil ilimitada',
                                  '✅ Catálogo de productos ilimitado',
                                ]
                              : [
                                  '✅ 3 Publicaciones por semana',
                                  '✅ 5 Imágenes por publicación',
                                  '✅ Galería de perfil (3 imágenes)',
                                  '✅ Recepción de reseñas y calificaciones',
                                ]
                          : isPremiumOrPlus
                              ? [
                                  '✅ Perfil Verificado (Palomita Azul)',
                                  '✅ Prioridad destacada en búsquedas',
                                  '✅ Galería de imágenes ilimitada',
                                  '✅ Anuncios ilimitados',
                                  '✅ Oficios ilimitados por perfil',
                                  '✅ Perfiles ilimitados por cuenta',
                                  '✅ Publicación de empleos',
                                  '✅ Recepción de reseñas y calificaciones',
                                  '✅ Agenda para citas',
                                ]
                              : [
                                  '✅ 3 Anuncios semanales',
                                  '✅ Hasta 3 oficios por perfil',
                                  '✅ Recepción de reseñas y calificaciones',
                                  '✅ Galería de 5 imágenes',
                                  '✅ Hasta 2 perfiles por cuenta',
                                  '✅ Agenda para citas',
                                  '✅ Publicación de empleos',
                                  '✅ Catálogo de servicios y productos',
                                ];

                      const benefitList = benefitLines.join('\n');
                      const graceDate = graceDeadline.toLocaleDateString('es-MX', { timeZone: 'America/Mexico_City', day: 'numeric', month: 'long', year: 'numeric' });

                      // Notificación in-app
                      await prisma.notification.create({
                          data: {
                              userId: dbSub.userId,
                              title: `⚠️ Pago fallido — Plan ${planName} suspendido temporalmente`,
                              message: `Tu pago del plan ${planName} no pudo procesarse.\n\n🔄 Reintento automático: el sistema intentará cobrar nuevamente mañana (en 1 día). Si este cobro falla, tu cuenta pasará automáticamente al Plan Gratuito.\n\nMientras no se procese el pago, tus beneficios estarán SUSPENDIDOS (no eliminados):\n\n${benefitList}\n\nTus datos, fotos y reseñas están seguros. En cuanto el pago sea exitoso, todos tus beneficios se recuperarán automáticamente.`,
                              type: 'PAYMENT_FAILED',
                              link: '/suscripcion',
                              read: false,
                          }
                      });

                      // Email al usuario
                      try {
                          await sendGracePeriodEmail(
                              dbSub.user.email,
                              dbSub.user.name || 'Usuario',
                              planName,
                              graceDeadline,
                              benefitLines
                          );
                      } catch (emailErr) {
                          console.error('[WEBHOOK] Failed to send grace period email:', emailErr);
                      }

                      console.log(`[WEBHOOK] Grace period set for userId ${dbSub.userId} until ${graceDeadline.toISOString()}`);
                  }
              }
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
        select: {
          id: true,
          userId: true,
          planType: true,
          graceDeadline: true,
          graceNotified: true,
          user: { select: { email: true, name: true } },
        },
      });

      if (dbSub?.user?.email) {
          console.log(`[WEBHOOK] Sending trial ending email to user ${dbSub.userId}`);
          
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
      
      const dbSubWithUser = await prisma.subscription.findFirst({
          where: { stripeCustomerId: subscription.customer as string },
          select: {
            id: true,
            userId: true,
            planType: true,
            graceDeadline: true,
            graceNotified: true,
            user: { select: { email: true, name: true } },
          },
      });
      const dbSub = dbSubWithUser;
      
      if (dbSub) {
          const now = new Date();
          const graceDeadline = (dbSub as any).graceDeadline as Date | null;

          if (graceDeadline && graceDeadline > now) {
              // Aún dentro del periodo de gracia: marcar como cancelado pero conservar datos
              console.log(`[WEBHOOK] Subscription deleted but within grace period for userId ${dbSub.userId}. Grace deadline: ${graceDeadline}`);
              await (prisma.subscription as any).update({
                  where: { id: dbSub.id },
                  data: { status: 'canceled' }
              });
          } else {
              // Fuera del periodo de gracia o sin él: degradar inmediatamente a FREE
              const freePlan = dbSub.planType.startsWith('MERCADITO') ? 'MERCADITO_FREE' : 'PROFESSIONAL_FREE';
              const freePlanLabel = dbSub.planType.startsWith('MERCADITO') ? 'Mercadito' : 'Profesional';
              console.log(`[WEBHOOK] Grace period expired or not set. Downgrading userId ${dbSub.userId} to ${freePlan}`);

              await (prisma.subscription as any).update({
                  where: { id: dbSub.id },
                  data: {
                      status: 'canceled',
                      planType: freePlan,
                      cancelAtPeriodEnd: false,
                      currentPeriodEnd: null,
                      graceDeadline: null,
                      graceNotified: false,
                  } as any
              });

              // Revert Oficio Perks (ocultar, no eliminar)
              await prisma.oficio.updateMany({
                  where: { ownerId: dbSub.userId },
                  data: { verified: false, priority: 0 } as any
              });

              // Enviar notificación + email de degradación
              await prisma.notification.create({
                  data: {
                      userId: dbSub.userId,
                      title: '📋 Tu plan ha pasado al nivel gratuito',
                      message: 'El periodo de gracia ha terminado y tu suscripción ha sido cancelada. Tu cuenta ahora está en el plan gratuito. Tus datos (fotos, reseñas, vacantes) se conservan de forma segura. Puedes volver a suscribirte en cualquier momento para recuperar todos tus beneficios.',
                      type: 'SUBSCRIPTION_DOWNGRADED',
                      link: '/suscripcion',
                      read: false,
                  }
              });

              // Email de confirmación de degradación
              if (dbSubWithUser?.user) {
                  try {
                      await sendSubscriptionDowngradedEmail(
                          dbSubWithUser.user.email,
                          dbSubWithUser.user.name || 'Usuario',
                          freePlanLabel
                      );
                  } catch (emailErr) {
                      console.error('[WEBHOOK] Failed to send downgrade email:', emailErr);
                  }
              }
          }
      }
  }

  return new NextResponse(null, { status: 200 });
  } catch (processingError) {
    console.error("[WEBHOOK] Processing failed, releasing event claim:", processingError);
    await prisma.processedStripeEvent.delete({ where: { id: event.id } }).catch(() => undefined);
    return new NextResponse("Webhook handler failed", { status: 500 });
  }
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
             where: { userId: userId },
             select: { status: true },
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
        // trialUsed se activa si: (1) el status actual es 'trialing', O (2) la suscripción de Stripe
        // tiene trial_end definido (evidencia de que hubo un trial, aunque ya cambió de estado).
        // Esto protege contra el caso donde el evento 'trialing' fue perdido o no se procesó.
        const isTrialing = finalStatus === 'trialing';
        const hadTrial = isTrialing || (subAny.trial_end != null);

        // Upsert Subscription — also clear grace period on payment success
        const sub = await (prisma.subscription as any).upsert({
          where: {
            userId: userId,
          },
          update: {
            stripeCustomerId: subAny.customer as string,
            planType: (planType || 'PROFESSIONAL_BASIC') as any,
            status: finalStatus,
            currentPeriodEnd: expiryDate,
            cancelAtPeriodEnd: subAny.cancel_at_period_end || false,
            graceDeadline: null,   // limpia el periodo de gracia al pagar
            graceNotified: false,
            // IMPORTANTE: Solo activar trialUsed, nunca desactivarlo
            // Si hubo trial (isTrialing ahora, o trial_end en Stripe), marcar como true permanentemente
            ...(hadTrial ? { trialUsed: true } : {}),
          },
          create: {
            userId: userId,
            stripeCustomerId: subAny.customer as string,
            planType: (planType || 'PROFESSIONAL_BASIC') as any,
            status: finalStatus,
            currentPeriodEnd: expiryDate,
            cancelAtPeriodEnd: subAny.cancel_at_period_end || false,
            trialUsed: hadTrial,
          },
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
        if (finalStatus === "active" || finalStatus === "trialing") {
            await prisma.user.update({
                where: { id: userId },
                data: { role: "OWNER", onboardingComplete: true },
            });
            console.log(`[WEBHOOK] User role updated to: OWNER`);
        }
        
    } catch (dbError) {
        console.error("[WEBHOOK] Database Error:", dbError);
        throw dbError;
    }
}
