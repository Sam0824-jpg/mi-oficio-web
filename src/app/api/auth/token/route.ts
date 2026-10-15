import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { encodeAccessToken } from "@/lib/access-token";
import { parseBody } from "@/lib/parse-body";
import { getPrisma } from "@/lib/prisma";
import { checkRateLimit, getRequestIp, recordFailedAttempt, resetAttempts } from "@/lib/rate-limit";
import { accessTokenBody } from "@/lib/schemas";

export const dynamic = "force-dynamic";

/**
 * Inicio de sesión para un cliente que no guarda cookies. Devuelve el mismo
 * JWT cifrado que Auth.js pondría en la cookie. Las rutas que llaman a
 * `auth()` lo aceptan en `Authorization: Bearer`.
 */
export async function POST(req: Request) {
  try {
    const parsed = parseBody(accessTokenBody, await req.json().catch(() => null));
    if (!parsed.ok) return parsed.response;

    const email = parsed.data.email;
    const password = parsed.data.password;
    const ip = await getRequestIp();
    const pairKey = `login:${ip}:${email.toLowerCase()}`;
    const ipKey = `login-ip:${ip}`;
    const pairLimit = await checkRateLimit(pairKey);
    const ipLimit = await checkRateLimit(ipKey);
    if (!pairLimit.success || !ipLimit.success) {
      const waitTimeMs = pairLimit.waitTimeMs ?? ipLimit.waitTimeMs ?? 60_000;
      return NextResponse.json(
        { error: pairLimit.message ?? ipLimit.message ?? "Demasiados intentos fallidos." },
        { status: 429, headers: { "Retry-After": String(Math.max(1, Math.ceil(waitTimeMs / 1000))) } },
      );
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        password: true,
        sessionVersion: true,
        onboardingComplete: true,
        emailVerified: true,
      },
    });

    const passwordsMatch = user?.password
      ? await bcrypt.compare(password, user.password)
      : false;

    if (!user || !passwordsMatch) {
      await recordFailedAttempt(pairKey);
      await recordFailedAttempt(ipKey, 20);
      return NextResponse.json({ error: "Credenciales incorrectas." }, { status: 401 });
    }

    await resetAttempts(pairKey);
    await resetAttempts(ipKey);

    const token = await encodeAccessToken({
      sub: String(user.id),
      id: String(user.id),
      email: user.email,
      name: user.name,
      role: user.role,
      sessionVersion: user.sessionVersion,
      onboardingComplete: user.onboardingComplete,
      emailVerified: Boolean(user.emailVerified),
    });

    return NextResponse.json({
      token,
      expiresIn: 30 * 24 * 60 * 60,
    });
  } catch (error) {
    console.error("[auth/token]", error);
    return NextResponse.json({ error: "No se pudo iniciar sesión." }, { status: 500 });
  }
}
