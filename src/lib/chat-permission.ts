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
      subscriptions: {
        select: { planType: true, status: true, currentPeriodEnd: true },
      },
    },
  });

  const features = getSubscriptionFeatures(getUserActivePlan(sender));
  if (!features.canUseChat) {
    return {
      ok: false as const,
      response: NextResponse.json(NO_CHAT, { status: 403 }),
    };
  }
  return { ok: true as const };
}
