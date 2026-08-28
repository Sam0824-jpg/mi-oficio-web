import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
    OAUTH_INTENT_COOKIE,
    OAUTH_INTENT_MAX_AGE,
    signOAuthIntent,
} from "@/lib/oauth-intent";
import { parseBody } from "@/lib/parse-body";
import { oauthIntentBody } from "@/lib/schemas";

export async function POST(req: Request) {
    let raw: unknown;
    try {
        raw = await req.json();
    } catch {
        return NextResponse.json({ error: "Body inválido" }, { status: 400 });
    }

    const parsed = parseBody(oauthIntentBody, raw);
    if (!parsed.ok) return parsed.response;
    const { mode } = parsed.data;

    try {
        const token = signOAuthIntent(mode);
        const store = await cookies();
        store.set({
            name: OAUTH_INTENT_COOKIE,
            value: token,
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: OAUTH_INTENT_MAX_AGE,
        });
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error("oauth-intent:", error);
        return NextResponse.json({ error: "No se pudo iniciar el flujo" }, { status: 500 });
    }
}
