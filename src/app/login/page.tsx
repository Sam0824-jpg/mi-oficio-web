"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { LoginForm } from "@/components/login/LoginForm";
import { LoginHeader } from "@/components/login/LoginHeader";
import { AuthPageLoading } from "@/components/login/AuthPageLoading";
import { safeCallbackUrl } from "@/lib/safe-callback-url";

function LoginContent() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const busyRef = useRef(false);

  const searchParams = useSearchParams();
  const callbackUrl = safeCallbackUrl(searchParams.get("callbackUrl"));

  useEffect(() => {
    void fetch("/api/auth/oauth-intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "login" }),
    });

    // Check for error param
    const errorParam = searchParams.get("error");
    if (errorParam === "UnregisteredAccount") {
      setError("Esta cuenta no está registrada. Por favor regístrate primero.");
    } else if (errorParam === "OAuthAccountNotLinked") {
      setError("Este email ya está registrado con otro método. Por favor inicia sesión con ese método.");
    } else if (errorParam === "Configuration") {
      setError("Error temporal de conexión. Por favor intenta de nuevo en unos segundos.");
    } else if (errorParam) {
      // Show generic error for debugging and fallback
      setError(`Error al iniciar sesión: ${errorParam}`);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status || busyRef.current) return;
    busyRef.current = true;
    setError("");
    setStatus("Iniciando sesión...");

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (res?.error) {
        if (res.code === "rate_limited") {
          setError("Demasiados intentos fallidos. Intenta de nuevo en unos minutos.");
        } else if (res.error === "CredentialsSignin") {
          setError("Credenciales incorrectas.");
        } else {
          setError("Error al iniciar sesión.");
        }
        setStatus("");
      } else {
        setStatus(`Login exitoso. Redirigiendo...`);
        // Force reload to ensure session is picked up
        window.location.href = callbackUrl;
      }
    } catch {
      setError("Ocurrió un error inesperado.");
      setStatus("");
    } finally {
      busyRef.current = false;
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] py-12">
      <Card className="w-full max-w-md mx-4">
        <LoginHeader />
        <LoginForm
          email={email}
          password={password}
          error={error}
          status={status}
          onEmailChange={setEmail}
          onPasswordChange={setPassword}
          onSubmit={handleSubmit}
          onError={setError}
          callbackUrl={callbackUrl}
        />
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthPageLoading />}>
      <LoginContent />
    </Suspense>
  );
}
