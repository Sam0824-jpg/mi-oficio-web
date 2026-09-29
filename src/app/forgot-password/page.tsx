"use client";

import { useState, useEffect, Suspense, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { ForgotPasswordForm } from "@/components/login/ForgotPasswordForm";
import { ForgotPasswordFooter } from "@/components/login/ForgotPasswordFooter";
import { ForgotPasswordHeader } from "@/components/login/ForgotPasswordHeader";
import { AuthPageLoading } from "@/components/login/AuthPageLoading";

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(() => searchParams.get("email")?.trim() ?? "");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const busyRef = useRef(false);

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
    if (loading || cooldown > 0 || busyRef.current) return;

    busyRef.current = true;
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
        throw new Error(typeof data.error === "string" ? data.error : "Algo salió mal.");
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
      busyRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50/50 p-4">
      <Card className="w-full max-w-md shadow-xl border-gray-100 dark:border-gray-800">
        <ForgotPasswordHeader />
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
        <ForgotPasswordFooter />
      </Card>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<AuthPageLoading />}>
      <ForgotPasswordContent />
    </Suspense>
  );
}
