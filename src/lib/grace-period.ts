import { getPrisma } from "@/lib/prisma";

/**
 * Degrada suscripciones cuyo periodo de gracia ya venció.
 *
 * Antes esto corría dentro de GET /api/users/me: cada visita al perfil
 * escribía en Subscription, Oficio y Notification. Un GET no debe mutar.
 * El cron de reminders lo ejecuta de forma periódica; el webhook de Stripe
 * sigue siendo el camino principal.
 */
export async function enforceExpiredGracePeriods(now = new Date()) {
    const prisma = getPrisma();

    const expired = await prisma.subscription.findMany({
        where: {
            status: "canceled",
            graceDeadline: { lt: now },
            NOT: { planType: { in: ["PROFESSIONAL_FREE", "MERCADITO_FREE"] } },
        },
        select: {
            id: true,
            userId: true,
            planType: true,
        },
        take: 100,
        orderBy: { graceDeadline: "asc" },
    });

    let downgraded = 0;

    for (const sub of expired) {
        const freePlan = sub.planType.startsWith("MERCADITO")
            ? "MERCADITO_FREE"
            : "PROFESSIONAL_FREE";

        await prisma.subscription.update({
            where: { id: sub.id },
            data: {
                planType: freePlan,
                graceDeadline: null,
                graceNotified: false,
                cancelAtPeriodEnd: false,
                currentPeriodEnd: null,
            },
        });

        await prisma.oficio.updateMany({
            where: { ownerId: sub.userId },
            data: { verified: false, priority: 0 },
        });

        const alreadyNotified = await prisma.notification.findFirst({
            where: { userId: sub.userId, type: "SUBSCRIPTION_DOWNGRADED" },
            orderBy: { createdAt: "desc" },
        });
        const recentlyNotified =
            alreadyNotified &&
            now.getTime() - alreadyNotified.createdAt.getTime() < 24 * 60 * 60 * 1000;

        if (!recentlyNotified) {
            await prisma.notification.create({
                data: {
                    userId: sub.userId,
                    title: "📋 Tu plan ha pasado al nivel gratuito",
                    message:
                        "El periodo de gracia ha terminado. Tu cuenta ahora está en el plan gratuito. Tus datos se conservan de forma segura. Puedes volver a suscribirte en cualquier momento.",
                    type: "SUBSCRIPTION_DOWNGRADED",
                    link: "/suscripcion",
                    read: false,
                },
            });
        }

        downgraded += 1;
    }

    return { scanned: expired.length, downgraded };
}

/** Vista de lectura: no escribe, pero el cliente no ve un plan de pago ya vencido. */
export function presentSubscriptionAfterGrace<T extends {
    planType: string;
    status: string;
    graceDeadline?: Date | string | null;
}>(sub: T, now = new Date()): T {
    if (
        sub.graceDeadline &&
        new Date(sub.graceDeadline) < now &&
        sub.status === "canceled" &&
        !sub.planType.includes("FREE")
    ) {
        return {
            ...sub,
            planType: sub.planType.startsWith("MERCADITO") ? "MERCADITO_FREE" : "PROFESSIONAL_FREE",
            graceDeadline: null,
        };
    }
    return sub;
}
