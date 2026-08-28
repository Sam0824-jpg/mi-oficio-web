import { createHmac, timingSafeEqual } from "crypto";

/**
 * Intención OAuth (login vs registro).
 *
 * Antes el cliente escribía `auth_mode`, `registration_role` y
 * `registration_plan` con `document.cookie`. Cualquiera podía ponerse
 * `OWNER` o crear una cuenta desde /login sin pasar por /register.
 * Esta cookie es httpOnly, firmada con AUTH_SECRET y caduca en 10 minutos
 * (el ida y vuelta con Google). El rol y el plan ya no viajan aquí: se
 * eligen después, con sesión, vía `/api/users/upgrade` o Stripe.
 */

export const OAUTH_INTENT_COOKIE = "fyne_oauth_intent";
export const OAUTH_INTENT_MAX_AGE = 10 * 60;

export type OAuthMode = "register" | "login";

type IntentPayload = {
    mode: OAuthMode;
    exp: number;
};

function getSecret(): string | null {
    return process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? null;
}

function hmac(value: string, secret: string): string {
    return createHmac("sha256", secret).update(value).digest("base64url");
}

export function signOAuthIntent(mode: OAuthMode): string {
    const secret = getSecret();
    if (!secret) {
        throw new Error("AUTH_SECRET no está configurado");
    }
    const payload = Buffer.from(
        JSON.stringify({
            mode,
            exp: Math.floor(Date.now() / 1000) + OAUTH_INTENT_MAX_AGE,
        } satisfies IntentPayload)
    ).toString("base64url");
    return `${payload}.${hmac(payload, secret)}`;
}

export function verifyOAuthIntent(token: string | undefined | null): IntentPayload | null {
    if (!token) return null;
    const secret = getSecret();
    if (!secret) return null;

    const dot = token.lastIndexOf(".");
    if (dot <= 0) return null;
    const payload = token.slice(0, dot);
    const sig = token.slice(dot + 1);
    if (!payload || !sig) return null;

    const expected = hmac(payload, secret);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

    try {
        const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as IntentPayload;
        if (data.mode !== "register" && data.mode !== "login") return null;
        if (typeof data.exp !== "number" || data.exp < Math.floor(Date.now() / 1000)) return null;
        return data;
    } catch {
        return null;
    }
}
