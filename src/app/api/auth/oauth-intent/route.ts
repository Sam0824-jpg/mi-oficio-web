import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
    OAUTH_INTENT_COOKIE,
    OAUTH_INTENT_MAX_AGE,
    signOAuthIntent,
    type OAuthMode,
} from "@/lib/oauth-intent";

export async function POST(req: Request) {
    let mode: unknown;
    try {
        const body = await req.json();
        mode = body?.mode;
    } catch {
        return NextResponse.json({ error: "Body inválido" }, { status: 400 });
    }

    if (mode !== "register" && mode !== "login") {
        return NextResponse.json({ error: "mode debe ser register o login" }, { status: 400 });
    }

    try {
        const token = signOAuthIntent(mode as OAuthMode);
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
