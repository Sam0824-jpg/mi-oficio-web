"use client";

import { useEffect, useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { loginWithCallback } from "@/lib/safe-callback-url";

export function VerifyEmailBanner() {
  const { data: session, status } = useSession();
  const [needed, setNeeded] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    if (status !== "authenticated") {
      setNeeded(false);
      return;
    }
    const sessionSaysUnverified =
      (session?.user as { emailVerified?: boolean } | undefined)?.emailVerified === false;
    if (sessionSaysUnverified) setNeeded(true);

    let cancelled = false;
    fetch("/api/users/me", { cache: "no-store" })
      .then((res) => {
        if (res.status === 401) {
          window.location.href = loginWithCallback();
          return null;
        }
        if (!res.ok) throw new Error("me");
        return res.json();
      })
      .then((data) => {
        if (cancelled || !data) return;
        setNeeded(Boolean(data?.user) && !data.user.emailVerified);
      })
      .catch(() => {
        // Si /me falla, no fingir verificado: se queda lo que dijo la sesión
      });
    return () => {
      cancelled = true;
    };
  }, [status, session]);

  if (!needed) return null;

  const resend = async () => {
    if (sending || busyRef.current) return;
    busyRef.current = true;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/verify-email", { method: "PUT" });
      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(typeof data?.error === "string" ? data.error : "No se pudo enviar el correo.");
        return;
      }
      setSent(true);
    } catch {
      setError("No se pudo enviar el correo.");
    } finally {
      busyRef.current = false;
      setSending(false);
    }
  };

  return (
    <div className="border-b bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
      <div className="container mx-auto flex flex-col gap-2 px-4 py-2 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p>
          Verifica tu correo para reseñar, seguir, escribir a otros, postularte y publicar.
          {sent ? " Te enviamos un enlace nuevo." : ""}
        </p>
        <div className="flex items-center gap-2">
          {error && <span className="text-xs text-red-700 dark:text-red-300">{error}</span>}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={resend}
            disabled={sending || sent}
            className="shrink-0"
          >
            {sending ? "Enviando…" : sent ? "Correo enviado" : "Reenviar correo"}
          </Button>
        </div>
      </div>
    </div>
  );
}
