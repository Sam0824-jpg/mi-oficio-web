/**
 * Elegibilidad para la prueba gratuita de 7 días.
 *
 * Antes esta regla estaba duplicada en el servidor (stripe/checkout) y en la
 * pantalla de suscripción, y ambas copias trataban cualquier suscripción en
 * estado 'active' como "ya tuvo suscripción". Como el registro crea siempre una
 * suscripción gratuita 'active', quien se registraba por email nunca recibía la
 * prueba, mientras que quien entraba por Google o Facebook eligiendo un plan de
 * pago sí, porque a ese le quedaba una fila 'incomplete'.
 *
 * La fuente de verdad es `trialUsed`, que el webhook de Stripe activa cuando la
 * suscripción entra en 'trialing' y nunca se vuelve a poner en false. Como
 * respaldo se consideran señales de que existió facturación real: un periodo de
 * cobro registrado, o un estado que solo puede venir de una suscripción de pago.
 */

export const TRIAL_ELIGIBLE_PLANS = new Set(["PROFESSIONAL_BASIC", "MERCADITO_PLUS"]);

/** Estados que solo aparecen en suscripciones que pasaron por Stripe. */
const BILLED_STATUSES = new Set(["trialing", "past_due", "unpaid", "canceled", "cancelled"]);

export interface TrialSubscriptionInfo {
    trialUsed?: boolean | null;
    status?: string | null;
    currentPeriodEnd?: Date | string | null;
}

/**
 * Un plan gratuito en estado 'active' sin periodo de cobro es simplemente el
 * resultado de registrarse, así que no cuenta como historial.
 */
export function hasTrialOrBillingHistory(
    subscriptions: TrialSubscriptionInfo[] | null | undefined
): boolean {
    if (!subscriptions || subscriptions.length === 0) return false;

    return subscriptions.some((sub) => {
        if (!sub) return false;
        if (sub.trialUsed === true) return true;
        if (sub.currentPeriodEnd) return true;
        return !!sub.status && BILLED_STATUSES.has(sub.status);
    });
}

export function isTrialEligibleFor(
    subscriptions: TrialSubscriptionInfo[] | null | undefined,
    planType: string | null | undefined
): boolean {
    if (!planType || !TRIAL_ELIGIBLE_PLANS.has(planType)) return false;
    return !hasTrialOrBillingHistory(subscriptions);
}
