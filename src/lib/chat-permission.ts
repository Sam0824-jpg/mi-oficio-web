import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";

const NO_CHAT = {
  error: "Tu plan actual no incluye la función de chat. Actualiza tu plan.",
} as const;

export async function requireChatAccess(userId: number) {
  const prisma = getPrisma();
  const sender = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      subscriptions: {
        select: { planType: true, status: true, currentPeriodEnd: true },
      },
    },
  });

  // El cliente no paga chat: escribe a negocios. El plan solo cierra
  // que un profesional gratis inicie hilos nuevos.
  if (sender?.role === "USER") {
    return { ok: true as const };
  }

  const features = getSubscriptionFeatures(getUserActivePlan(sender));
  if (!features.canUseChat) {
    return {
      ok: false as const,
      response: NextResponse.json(NO_CHAT, { status: 403 }),
    };
  }
  return { ok: true as const };
}
