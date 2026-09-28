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

const ONBOARDING_INCOMPLETE = {
  error: "Termina de crear tu cuenta para continuar.",
  code: "ONBOARDING_INCOMPLETE",
} as const;

/**
 * Sesión con el alta cerrada. No cubre complete-onboarding, upgrade ni
 * checkout: esas rutas son las que ponen el flag.
 */
export async function requireOnboardedUser() {
  const authz = await requireUserId();
  if (!authz.ok) return authz;

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: authz.userId },
    select: { onboardingComplete: true },
  });
  if (!user?.onboardingComplete) {
    return {
      ok: false as const,
      response: NextResponse.json(ONBOARDING_INCOMPLETE, { status: 403 }),
    };
  }
  return { ok: true as const, userId: authz.userId };
}

/**
 * Sesión más alta cerrada y correo verificado.
 *
 * El registro deja entrar sin verificar; esto cierra las acciones que tocan a
 * terceros o publican contenido. Las cuentas anteriores a este cambio ya
 * tienen `emailVerified` rellenado por la migración.
 */
export async function requireVerifiedUser() {
  const authz = await requireUserId();
  if (!authz.ok) return authz;

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: authz.userId },
    select: { emailVerified: true, onboardingComplete: true },
  });
  if (!user?.onboardingComplete) {
    return {
      ok: false as const,
      response: NextResponse.json(ONBOARDING_INCOMPLETE, { status: 403 }),
    };
  }
  if (!user?.emailVerified) {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          error: "Verifica tu correo para continuar.",
          code: "EMAIL_NOT_VERIFIED",
        },
        { status: 403 },
      ),
    };
  }
  return { ok: true as const, userId: authz.userId };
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
      response: NextResponse.json({ error: "No tienes permiso" }, { status: 403 }),
    };
  }
  return { ok: true as const };
}

/** Resuelve un oficio del usuario: id pedido, o el único que tenga. */
export async function resolveOwnedOficio(userId: number, oficioId?: number | null) {
  const prisma = getPrisma();
  if (oficioId) {
    const oficio = await prisma.oficio.findFirst({
      where: { id: oficioId, ownerId: userId },
      select: { id: true, titulo: true },
    });
    if (!oficio) {
      return {
        ok: false as const,
        response: NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 }),
      };
    }
    return { ok: true as const, oficio };
  }

  const oficios = await prisma.oficio.findMany({
    where: { ownerId: userId },
    select: { id: true, titulo: true },
    take: 2,
  });
  if (oficios.length === 0) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Debes tener un oficio registrado." },
        { status: 403 }
      ),
    };
  }
  if (oficios.length > 1) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Elige un perfil (oficioId)." },
        { status: 400 }
      ),
    };
  }
  return { ok: true as const, oficio: oficios[0] };
}
