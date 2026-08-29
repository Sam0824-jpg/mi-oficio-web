"use client";

import { useState, useEffect, Suspense } from "react";
import { signIn } from "next-auth/react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/components/login/LoginForm";

function LoginContent() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const searchParams = useSearchParams();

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
    setError("");
    setStatus("Iniciando sesión...");

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (res?.error) {
        if (res.error === "CredentialsSignin") {
          setError("Credenciales incorrectas.");
        } else {
          setError("Error al iniciar sesión.");
        }
        setStatus("");
      } else {
        setStatus(`Login exitoso. Redirigiendo...`);
        // Force reload to ensure session is picked up
        window.location.href = "/profile";
      }
    } catch {
      setError("Ocurrió un error inesperado.");
      setStatus("");
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] py-12">
      <Card className="w-full max-w-md mx-4">
        <CardHeader className="space-y-1">
          <div className="flex justify-center mb-4">
            <Image src="/3.png" alt="FyNe Logo" width={80} height={80} className="object-contain dark:invert" />
          </div>
          <CardTitle className="text-2xl font-bold text-center">Iniciar Sesión</CardTitle>
          <CardDescription className="text-center">
            Ingresa tus credenciales para acceder
          </CardDescription>
        </CardHeader>
        <LoginForm
          email={email}
          password={password}
          error={error}
          status={status}
          onEmailChange={setEmail}
          onPasswordChange={setPassword}
          onSubmit={handleSubmit}
          onError={setError}
        />
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Cargando...</div>}>
      <LoginContent />
    </Suspense>
  );
}
