/**
 * Relación única entre planes de pago y precios de Stripe.
 *
 * El servidor NUNCA debe confiar en el priceId que manda el cliente: con el par
 * (planType premium, priceId barato) se podía pagar un plan y recibir otro.
 */
export const PAID_PLAN_PRICE_IDS: Record<string, string | undefined> = {
    PROFESSIONAL_BASIC: process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC,
    PROFESSIONAL_PREMIUM: process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM,
    MERCADITO_PLUS: process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PLUS,
};

/** Devuelve el priceId configurado para un plan de pago, o null si el plan no es válido. */
export function resolvePriceId(planType: unknown): string | null {
    if (typeof planType !== "string") return null;
    return PAID_PLAN_PRICE_IDS[planType] ?? null;
}
