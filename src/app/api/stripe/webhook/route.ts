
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
    const subscription = await stripe.subscriptions.retrieve(
      session.subscription as string
    );

    console.log(`[WEBHOOK] checkout.session.completed: ${session.id}`);
    console.log(`[WEBHOOK] metadata:`, session.metadata);
    console.log(`[WEBHOOK] subscription status: ${subscription.status}`);

    if (!session?.metadata?.userId) {
      console.error("[WEBHOOK] Error: User id is required in metadata");
      return new NextResponse("User id is required", { status: 400 });
    }

    const planType = session.metadata.planType as any; // Cast to any to avoid runtime import issues
    const userId = parseInt(session.metadata.userId);

    console.log(`[WEBHOOK] Updating subscription for userId: ${userId}, plan: ${planType}`);

    // Safe parsing for fields that might be missing or differently named
    const subAny = subscription as any;
    const periodEnd = subAny.current_period_end || subAny.currentPeriodEnd; // Handle snake or camel case
    // Fallback to 30 days from now if date is missing (should not happen, but prevents crash)
    const expiryDate = periodEnd ? new Date(periodEnd * 1000) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); 

    try {
        // Upsert Subscription
        const sub = await prisma.subscription.upsert({
          where: {
            userId: userId,
          },
          update: {
            stripeCustomerId: subAny.customer as string,
            planType: planType,
            status: subAny.status,
            currentPeriodEnd: expiryDate,
          },
          create: {
            userId: userId,
            stripeCustomerId: subAny.customer as string,
            planType: planType,
            status: subAny.status,
            currentPeriodEnd: expiryDate,
          },
        });
        console.log(`[WEBHOOK] Subscription upserted:`, sub);

        // Update User/Oficio Verification/Priority based on Plan
        // Safe string checks
        const planStr = String(planType);
        // const isPremium = planStr === 'PROFESSIONAL_PREMIUM' || planStr === 'MERCADITO_PREMIUM'; // DEPRECATED: Auto-verify disabled
        const priorityLevel = (planStr.includes('PREMIUM')) ? 2 : (planStr.includes('BASIC') ? 1 : 0);

        // Update all oficios owned by user
        // Note: verified is NOT updated here anymore, as it requires manual verification step.
        const updateResult = await prisma.oficio.updateMany({
            where: { ownerId: userId },
            data: {
                // verified: isPremium, // REMOVED
                priority: priorityLevel
            } as any
        });
        console.log(`[WEBHOOK] Oficios updated:`, updateResult);

        // Update User Role to OWNER (since they have a subscription)
        // The detailed plan type is stored in the Subscription model
        await prisma.user.update({
            where: { id: userId },
            data: { role: 'OWNER' }
        });
        console.log(`[WEBHOOK] User role updated to: OWNER`);
        
    } catch (dbError) {
        console.error("[WEBHOOK] Database Error:", dbError);
        return new NextResponse(`Database Error: ${(dbError as Error).message}`, { status: 500 });
    }
  } else if (event.type === "invoice.payment_succeeded") {
    // Retrieve subscription from invoice event
    // invoice.payment_succeeded event data object IS the invoice
    const invoice = event.data.object as Stripe.Invoice;
    
    // cast to any because TS definition might be missing subscription property in some versions or strictness
    const subscriptionId = (invoice as any).subscription;

    if (subscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(
           subscriptionId as string
        );

        // Update expiry
        await prisma.subscription.updateMany({
          where: {
            stripeCustomerId: (subscription as any).customer as string,
          },
          data: {
            status: (subscription as any).status,
            currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
          },
        });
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
          // Send notification
          try {
            await sendTrialEndingEmail(dbSub.user.email, dbSub.user.name || 'Usuario');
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
                   planType: dbSub.planType.startsWith('MERCADITO') ? 'MERCADITO_FREE' : 'PROFESSIONAL_FREE' 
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
