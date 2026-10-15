import { NextResponse } from "next/server";
import { accessTokenSalt, decodeAccessToken, encodeAccessToken } from "@/lib/access-token";
import { parseBody } from "@/lib/parse-body";
import { resolvePriceId } from "@/lib/plans";
import { getPrisma } from "@/lib/prisma";
import { checkRequestLimit } from "@/lib/rate-limit";
import { browserHandoffBody } from "@/lib/schemas";
import { requireUserId } from "@/lib/auth";

export const dynamic = "force-dynamic";

const HANDOFF_SECONDS = 120;

function appOrigin(req: Request) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (configured) return configured;
  return new URL(req.url).origin;
}

/**
 * La app abre el checkout en el navegador para que el cupón se escriba ahí.
 * Este enlace, de dos minutos, deja la cookie de sesión y vuelve a /checkout
 * con client=app. Al terminar el pago, /return abre fyne://suscripcion.
 */
export async function POST(req: Request) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;

    const limit = await checkRequestLimit(`browser-handoff:${authz.userId}`, 10, 15 * 60 * 1000);
    if (!limit.success) {
      return NextResponse.json(
        { error: "Demasiados intentos. Inténtalo más tarde." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds ?? 60) } },
      );
    }

    const parsed = parseBody(browserHandoffBody, await req.json().catch(() => null));
    if (!parsed.ok) return parsed.response;
    if (!resolvePriceId(parsed.data.planType)) {
      return NextResponse.json({ error: "Plan no disponible." }, { status: 400 });
    }

    const code = await encodeAccessToken(
      {
        sub: String(authz.userId),
        purpose: "browser-handoff",
        planType: parsed.data.planType,
      },
      HANDOFF_SECONDS,
    );

    const url = new URL("/api/auth/browser-handoff", appOrigin(req));
    url.searchParams.set("code", code);
    return NextResponse.json({ url: url.toString() });
  } catch (error) {
    console.error("[auth/browser-handoff]", error);
    return NextResponse.json({ error: "No se pudo abrir el pago." }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const login = new URL("/login", req.url);
  const code = new URL(req.url).searchParams.get("code");
  if (!code) return NextResponse.redirect(login);

  const payload = await decodeAccessToken(code);
  const planType = typeof payload?.planType === "string" ? payload.planType : "";
  const userId = parseInt(String(payload?.sub ?? ""), 10);
  const priceId = resolvePriceId(planType);
  if (!payload || payload.purpose !== "browser-handoff" || !userId || !priceId) {
    return NextResponse.redirect(login);
  }

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      sessionVersion: true,
      onboardingComplete: true,
      emailVerified: true,
    },
  });
  if (!user) return NextResponse.redirect(login);

  const sessionToken = await encodeAccessToken({
    sub: String(user.id),
    id: String(user.id),
    email: user.email,
    name: user.name,
    role: user.role,
    sessionVersion: user.sessionVersion,
    onboardingComplete: user.onboardingComplete,
    emailVerified: Boolean(user.emailVerified),
  });

  const target = new URL("/checkout", req.url);
  target.searchParams.set("priceId", priceId);
  target.searchParams.set("planType", planType);
  target.searchParams.set("client", "app");

  const response = NextResponse.redirect(target);
  response.cookies.set(accessTokenSalt(), sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: accessTokenSalt().startsWith("__Secure-"),
    maxAge: 30 * 24 * 60 * 60,
  });
  return response;
}
