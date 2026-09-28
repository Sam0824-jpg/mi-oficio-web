"use client";

import { signIn } from "next-auth/react";

let oauthBusy = false;

/** Firma la intención en el servidor y luego redirige al proveedor. */
export async function startOAuth(
    provider: "google",
    mode: "register" | "login",
    callbackUrl: string
) {
    if (oauthBusy) return;
    oauthBusy = true;
    try {
        const res = await fetch("/api/auth/oauth-intent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode }),
        });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(typeof data.error === "string" ? data.error : "No se pudo iniciar sesión con Google. Intenta de nuevo.");
        }
        await signIn(provider, { callbackUrl });
    } finally {
        oauthBusy = false;
    }
}
