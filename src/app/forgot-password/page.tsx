"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import Link from "next/link";
import { KeyRound, ArrowLeft } from "lucide-react";
import { ForgotPasswordForm } from "@/components/login/ForgotPasswordForm";

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(() => searchParams.get("email")?.trim() ?? "");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  // Timer for cooldown
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (cooldown > 0) {
      interval = setInterval(() => {
        setCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [cooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldown > 0) return;

    setLoading(true);
    setSuccess(false);
    setError("");

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 429) {
          throw new Error("Por favor espera unos minutos antes de intentar de nuevo.");
        }
        throw new Error(data.error || "Algo salió mal.");
      }

      setSuccess(true);
      setCooldown(60); // 60 seconds cooldown
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Ocurrió un error inesperado.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50/50 p-4">
      <Card className="w-full max-w-md shadow-xl border-gray-100 dark:border-gray-800">
        <CardHeader className="space-y-1 text-center pb-2">
          <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4 text-primary">
            <KeyRound size={32} />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">Recuperar Contraseña</CardTitle>
          <CardDescription className="text-base text-gray-500">
            Ingresa tu correo y te enviaremos las instrucciones.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <ForgotPasswordForm
            email={email}
            loading={loading}
            success={success}
            error={error}
            cooldown={cooldown}
            onEmailChange={setEmail}
            onSubmit={handleSubmit}
            onTryAnother={() => {
              setSuccess(false);
              setEmail("");
              setCooldown(0);
            }}
          />
        </CardContent>
        <CardFooter className="flex justify-center border-t border-gray-50 bg-gray-50/50 p-6 rounded-b-xl">
          <Link href="/login" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors font-medium">
            <ArrowLeft size={16} />
            Volver al inicio de sesión
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Cargando...</div>}>
      <ForgotPasswordContent />
    </Suspense>
  );
}
