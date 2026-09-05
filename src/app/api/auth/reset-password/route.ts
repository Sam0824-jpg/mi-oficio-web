import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { hashToken } from "@/lib/tokens";
import { checkRequestLimit, getClientIp } from "@/lib/rate-limit";
import { parseBody } from "@/lib/parse-body";
import { resetPasswordBody } from "@/lib/schemas";
import { hashPassword } from "@/lib/password";
import { bumpSessionVersion } from "@/lib/session-version";

const MAX_ATTEMPTS_PER_IP = 10;
const WINDOW_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
  try {
    const limit = await checkRequestLimit(`reset-password:${getClientIp(req)}`, MAX_ATTEMPTS_PER_IP, WINDOW_MS);
    if (!limit.success) {
      return NextResponse.json(
        { error: "Demasiados intentos. Intenta de nuevo más tarde." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds ?? 60) } }
      );
    }

    const parsed = parseBody(resetPasswordBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { token, password } = parsed.data;

    const prisma = getPrisma();

    // Find user with valid token (en BD está guardado el hash, no el token)
    const user = await prisma.user.findFirst({
      where: {
        resetToken: hashToken(token),
        resetTokenExpiry: {
          gt: new Date()
        }
      },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ error: "El enlace de recuperación es inválido o ha expirado." }, { status: 400 });
    }

    const hashedPassword = await hashPassword(password);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null,
      }
    });
    await bumpSessionVersion(user.id);

    console.log(`[AUTH] Password reset successful for user ${user.id}`);

    return NextResponse.json({ message: "Password updated successfully" });

  } catch (error) {
    console.error("Reset Password Error:", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
