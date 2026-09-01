import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";

export async function getCurrentUserId() {
  const session = await auth();
  const fromSession = parseInt(String((session?.user as { id?: string })?.id || ""), 10);
  if (Number.isFinite(fromSession) && fromSession > 0) {
    return fromSession;
  }

  if (!session?.user?.email) return null;

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true }
  });

  return user?.id || null;
}

export async function requireUserId() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true as const, userId };
}

export async function requireOficioOwner(oficioId: number, userId: number) {
  const prisma = getPrisma();
  const oficio = await prisma.oficio.findUnique({
    where: { id: oficioId },
    select: { ownerId: true },
  });
  if (!oficio || oficio.ownerId !== userId) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Invalid profile selected" }, { status: 403 }),
    };
  }
  return { ok: true as const };
}
