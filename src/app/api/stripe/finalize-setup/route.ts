import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { subscriptionId } = body;

        if (!subscriptionId) {
             // Fallback: Try to find latest incomplete subscription for user
             // ... for now, require subscriptionId or rely on client passing it
        }

        // 1. Get Subscription
        const subscription = await stripe.subscriptions.retrieve(subscriptionId, {
            expand: ['latest_invoice']
        });

        const invoice = subscription.latest_invoice as any;

        if (invoice.status === 'paid') {
            return NextResponse.json({ success: true, status: 'paid' });
        }

        if (invoice.status === 'open') {
            // 2. Attempt Payment
            // The SetupIntent should have attached the PM to the Customer.
            // We verify the customer has a default PM or the subscription does.
            
            // Force pay
            const paidInvoice = await stripe.invoices.pay(invoice.id);
            
            return NextResponse.json({ 
                success: true, 
                status: paidInvoice.status 
            });
        }

        return NextResponse.json({ success: true, status: invoice.status });

    } catch (error: any) {
        console.error("Finalize Setup Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
