import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { finishClientOnboarding } from "@/lib/onboarding";

/**
 * Solo el camino "Cliente": no hay pago. Elegir profesional no llama esto.
 */
export async function POST() {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: authz.userId },
      select: { id: true, onboardingComplete: true, role: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    if (user.onboardingComplete) {
      return NextResponse.json({ success: true, alreadyComplete: true, role: user.role });
    }

    await finishClientOnboarding(user.id);
    return NextResponse.json({ success: true, role: "USER" });
  } catch (error) {
    console.error("Error completing client onboarding:", error);
    return NextResponse.json({ error: "No se pudo completar el registro." }, { status: 500 });
  }
}
