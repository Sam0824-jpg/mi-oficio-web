import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";

/**
 * Comprueba que una suscripción de Stripe pertenece al usuario autenticado.
 *
 * Sin este check, cualquier usuario logueado podía enviar el `sub_xxx` de otra
 * persona y operar sobre su suscripción (pagar facturas, cancelarla y recrearla).
 *
 * Se aceptan dos pruebas de propiedad:
 *  - `metadata.userId`, que se escribe al crear la suscripción en el checkout.
 *  - el `customer` de Stripe guardado en nuestra tabla Subscription, para
 *    suscripciones antiguas creadas sin metadata.
 */
export async function ownsStripeSubscription(
    subscription: Stripe.Subscription,
    userId: number
): Promise<boolean> {
    if (subscription.metadata?.userId) {
        return subscription.metadata.userId === String(userId);
    }

    const customerId = typeof subscription.customer === "string"
        ? subscription.customer
        : subscription.customer?.id;

    if (!customerId) return false;

    const local = await prisma.subscription.findUnique({
        where: { userId },
        select: { stripeCustomerId: true }
    });

    return !!local?.stripeCustomerId && local.stripeCustomerId === customerId;
}
