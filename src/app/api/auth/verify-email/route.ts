import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { hashToken } from "@/lib/tokens";
import { parseBody } from "@/lib/parse-body";
import { verifyEmailBody, verifyEmailResendBody } from "@/lib/schemas";
import { checkRequestLimit, getClientIp } from "@/lib/rate-limit";
import { requireUserId } from "@/lib/auth";
import { issueVerificationEmail } from "@/lib/email-verification";

export async function POST(req: Request) {
  try {
    const limit = await checkRequestLimit(`verify-email:${getClientIp(req)}`, 10, 15 * 60 * 1000);
    if (!limit.success) {
      return NextResponse.json(
        { error: "Demasiados intentos. Inténtalo más tarde." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds ?? 900) } },
      );
    }

    const parsed = parseBody(verifyEmailBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const tokenHash = hashToken(parsed.data.token);

    const prisma = getPrisma();
    const user = await prisma.user.findFirst({
      where: {
        emailVerifyToken: tokenHash,
        emailVerifyTokenExpiry: { gt: new Date() },
      },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "El enlace no es válido o ya caducó." },
        { status: 400 },
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: new Date(),
        emailVerifyToken: null,
        emailVerifyTokenExpiry: null,
      },
      select: { id: true },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error POST /api/auth/verify-email:", error);
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}

/** Reenvía el correo de verificación al usuario de la sesión. */
export async function PUT(req: Request) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;

    const parsed = parseBody(verifyEmailResendBody, await req.json().catch(() => ({})));
    if (!parsed.ok) return parsed.response;

    const limit = await checkRequestLimit(`verify-email-resend:${authz.userId}`, 3, 60 * 60 * 1000);
    if (!limit.success) {
      return NextResponse.json(
        { error: "Ya te enviamos varios correos. Revisa tu bandeja o inténtalo más tarde." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds ?? 3600) } },
      );
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: authz.userId },
      select: { id: true, email: true, name: true, emailVerified: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.emailVerified) {
      return NextResponse.json({ ok: true, alreadyVerified: true });
    }

    await issueVerificationEmail(user, { forApp: parsed.data.client === "app" });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error PUT /api/auth/verify-email:", error);
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}
