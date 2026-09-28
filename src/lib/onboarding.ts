import { getPrisma } from "@/lib/prisma";
import { resolveInitialPlan } from "@/lib/plans";

/**
 * Cierra el alta como cliente. Solo se llama cuando eligen "Cliente" a
 * propósito. Ir atrás o abandonar el pago no debe pasar por aquí.
 */
export async function finishClientOnboarding(userId: number): Promise<void> {
  const prisma = getPrisma();
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { role: "USER", onboardingComplete: true },
      select: { id: true },
    }),
    prisma.subscription.upsert({
      where: { userId },
      update: {
        planType: "PROFESSIONAL_FREE",
        status: "active",
      },
      create: {
        userId,
        planType: resolveInitialPlan(undefined),
        status: "active",
      },
    }),
  ]);
}

/**
 * Cierra el alta como profesional: plan gratis, prueba o pago confirmado.
 */
export async function finishProfessionalOnboarding(userId: number): Promise<void> {
  const prisma = getPrisma();
  await prisma.user.update({
    where: { id: userId },
    data: { role: "OWNER", onboardingComplete: true },
    select: { id: true },
  });
}
