"use client";

import { useEffect } from "react";
import { signOut, useSession } from "next-auth/react";
import { hasValidSession } from "@/lib/session-guard";
import { loginWithCallback } from "@/lib/safe-callback-url";

/**
 * Si el JWT se invalidó (contraseña cambiada) el layout ya vacía la
 * identidad, pero la pestaña sigue “dentro” hasta el siguiente fetch.
 * Aquí se cierra la sesión en el cliente en cuanto eso se ve.
 */
export function SessionGuard() {
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status !== "authenticated") return;
    if (hasValidSession(session)) return;
    void signOut({ callbackUrl: loginWithCallback() });
  }, [session, status]);

  return null;
}
