"use client";

import { signIn } from "next-auth/react";

/** Firma la intención en el servidor y luego redirige al proveedor. */
export async function startOAuth(
    provider: "google" | "facebook",
    mode: "register" | "login",
    callbackUrl: string
) {
    const res = await fetch("/api/auth/oauth-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
    });
    if (!res.ok) {
        throw new Error("No se pudo iniciar sesión con Google. Intenta de nuevo.");
    }
    await signIn(provider, { callbackUrl });
}
