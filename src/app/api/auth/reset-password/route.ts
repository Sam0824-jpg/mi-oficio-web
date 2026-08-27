import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import bcrypt from "bcryptjs"; 
import { hashToken } from "@/lib/tokens";
import { checkRequestLimit, getClientIp } from "@/lib/rate-limit";

const MAX_ATTEMPTS_PER_IP = 10;
const WINDOW_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
  try {
    const limit = checkRequestLimit(`reset-password:${getClientIp(req)}`, MAX_ATTEMPTS_PER_IP, WINDOW_MS);
    if (!limit.success) {
      return NextResponse.json(
        { error: "Demasiados intentos. Intenta de nuevo más tarde." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds ?? 60) } }
      );
    }

    const { token, password } = await req.json();

    if (!token || typeof token !== "string" || !password) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
    }

    const prisma = getPrisma();

    // Find user with valid token (en BD está guardado el hash, no el token)
    const user = await prisma.user.findFirst({
      where: {
        resetToken: hashToken(token),
        resetTokenExpiry: {
          gt: new Date()
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: "El enlace de recuperación es inválido o ha expirado." }, { status: 400 });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update user
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null
      }
    });

    console.log(`[AUTH] Password reset successful for user ${user.email}`);

    return NextResponse.json({ message: "Password updated successfully" });

  } catch (error) {
    console.error("Reset Password Error:", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
