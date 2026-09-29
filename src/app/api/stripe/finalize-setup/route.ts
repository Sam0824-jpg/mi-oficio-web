import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { ownsStripeSubscription } from "@/lib/stripe-ownership";
import { requireUserId } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { stripeFinalizeBody } from "@/lib/schemas";
import { invoiceClientSecret, isPaidInvoice, isZeroAmountInvoice } from "@/lib/stripe-invoice";

export async function POST(req: Request) {
    try {
        const authz = await requireUserId();
        if (!authz.ok) return authz.response;

        const parsed = parseBody(stripeFinalizeBody, await req.json());
        if (!parsed.ok) return parsed.response;
        const { subscriptionId } = parsed.data;

        const subscription = await stripe.subscriptions.retrieve(subscriptionId, {
            expand: ['latest_invoice']
        });

        if (!await ownsStripeSubscription(subscription, authz.userId)) {
            console.warn(`[FINALIZE_SETUP] Usuario ${authz.userId} intentó operar sobre ${subscriptionId}`);
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        // FIX: For free trials, the subscription immediately enters 'trialing' state.
        // We do NOT need to pay any invoice. Attempting to do so might throw an error.
        if (subscription.status === 'trialing') {
            return NextResponse.json({ success: true, status: 'trialing' });
        }

        const invoice = subscription.latest_invoice as any;
        
        if (!invoice) {
             console.log("[FINALIZE_SETUP] No latest invoice found. Returning subscription status.");
             return NextResponse.json({ success: true, status: subscription.status });
        }

        if (invoice.status === 'paid' || isPaidInvoice(invoice) || isZeroAmountInvoice(invoice)) {
            return NextResponse.json({ success: true, status: 'paid' });
        }

        if (subscription.status === 'active') {
            return NextResponse.json({ success: true, status: 'active' });
        }

        if (invoice.status === 'open') {
            // 2. Attempt Payment
            // The SetupIntent should have attached the PM to the Customer.
            // We verify the customer has a default PM or the subscription does.
            
            // Force pay
            try {
                const paidInvoice = await stripe.invoices.pay(invoice.id);
                return NextResponse.json({ 
                    success: true, 
                    status: paidInvoice.status 
                });
            } catch (payError: any) {
                // Check if 3DS is required
                if (payError.type === 'StripeCardError' && payError.code === 'authentication_required') {
                    // Refetch invoice to get the PI (which should now be initialized/waiting)
                    const refreshedInvoice = await stripe.invoices.retrieve(invoice.id, {
                        expand: ['confirmation_secret']
                    });
                    const clientSecret = invoiceClientSecret(refreshedInvoice);

                    if (clientSecret) {
                        return NextResponse.json({
                            success: false,
                            requiresAction: true,
                            clientSecret,
                            status: 'requires_action'
                        });
                    }
                }
                
                console.error("Pay invoice failed:", payError);
                throw payError;
            }
        }

        return NextResponse.json({ success: true, status: invoice.status });

    } catch (error: any) {
        console.error("Finalize Setup Error:", error);
        // Los errores de tarjeta sí son informativos para el usuario ("tarjeta
        // rechazada", "fondos insuficientes"). El resto se queda en el log.
        const message = error?.type === 'StripeCardError'
            ? error.message
            : "No se pudo finalizar el pago. Intenta de nuevo.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
