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

/** URL del checkout embebido para un plan de pago. */
export function checkoutHref(planType: string): string {
    const priceId = resolvePriceId(planType) ?? "";
    return `/checkout?priceId=${priceId}&planType=${planType}`;
}

/**
 * Planes que puede recibir una cuenta recién creada. Los de pago se conceden
 * únicamente desde el webhook de Stripe, después de confirmar el cobro.
 */
export const FREE_PLANS = new Set(["PROFESSIONAL_FREE", "MERCADITO_FREE"]);

/**
 * Plan inicial de una cuenta nueva. Se usa en los tres caminos de registro
 * (email, Google y Facebook) para que todos arranquen igual: si el plan pedido
 * no es gratuito se ignora, y el usuario pasará por el checkout normal.
 */
export function resolveInitialPlan(requested: unknown): "PROFESSIONAL_FREE" | "MERCADITO_FREE" {
    if (typeof requested === "string" && FREE_PLANS.has(requested)) {
        return requested as "PROFESSIONAL_FREE" | "MERCADITO_FREE";
    }
    // Un plan de pago pedido en el registro indica intención de Mercadito o de
    // Profesional; en ambos casos se arranca en el gratuito equivalente.
    if (typeof requested === "string" && requested.startsWith("MERCADITO")) {
        return "MERCADITO_FREE";
    }
    return "PROFESSIONAL_FREE";
}
