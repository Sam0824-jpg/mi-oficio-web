"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "ok" | "error">(token ? "loading" : "error");
  const [message, setMessage] = useState(
    token ? "Verificando tu correo…" : "Este enlace no es válido.",
  );

  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok) {
          setStatus("error");
          setMessage(typeof data?.error === "string" ? data.error : "El enlace no es válido o ya caducó.");
          return;
        }
        setStatus("ok");
        setMessage("Tu correo ya está verificado. Ya puedes reseñar, escribir y publicar.");
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
          setMessage("No se pudo verificar el correo. Inténtalo de nuevo.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="space-y-4 text-center">
      <h1 className="text-xl font-semibold">
        {status === "ok" ? "Correo verificado" : "Verificar correo"}
      </h1>
      <p className="text-sm text-muted-foreground">{message}</p>
      {status !== "loading" && (
        <Button asChild>
          <Link href="/profile">Ir a mi perfil</Link>
        </Button>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="pt-6">
          <Suspense fallback={<p className="text-center text-sm text-muted-foreground">Cargando…</p>}>
            <VerifyEmailContent />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
