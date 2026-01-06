
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import Stripe from "stripe";
import { SubscriptionPlan } from "@prisma/client";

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

    if (!session?.metadata?.userId) {
      return new NextResponse("User id is required", { status: 400 });
    }

    const planType = session.metadata.planType as SubscriptionPlan;
    const userId = parseInt(session.metadata.userId);

    // Upsert Subscription
    await prisma.subscription.upsert({
      where: {
        userId: userId,
      },
      update: {
        stripeCustomerId: (subscription as any).customer as string,
        planType: planType,
        status: (subscription as any).status,
        currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
      },
      create: {
        userId: userId,
        stripeCustomerId: (subscription as any).customer as string,
        planType: planType,
        status: (subscription as any).status,
        currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
      },
    });

    // Update User/Oficio Verification/Priority based on Plan
    const isPremium = planType === 'PROFESSIONAL_PREMIUM' || planType === 'MERCADITO_PREMIUM';
    const priorityLevel = (planType.includes('PREMIUM')) ? 2 : (planType.includes('BASIC') ? 1 : 0);

    // Update all oficios owned by user
    await prisma.oficio.updateMany({
        where: { ownerId: userId },
        data: {
            verified: isPremium,
            priority: priorityLevel
        }
    });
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
               }
           });
       }
  }

  return new NextResponse(null, { status: 200 });
}
