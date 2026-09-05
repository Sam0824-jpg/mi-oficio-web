import { getPrisma } from "@/lib/prisma";

/**
 * Invalida los JWT ya emitidos para este usuario. El callback `jwt` compara
 * `token.sessionVersion` con este valor; si no coinciden, la sesión se cae.
 */
export async function bumpSessionVersion(userId: number): Promise<void> {
  const prisma = getPrisma();
  await prisma.user.update({
    where: { id: userId },
    data: { sessionVersion: { increment: 1 } },
    select: { id: true },
  });
}
