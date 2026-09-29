"use client";

import { useState, Suspense, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { ResetPasswordForm } from "@/components/login/ResetPasswordForm";
import { ResetPasswordHeader } from "@/components/login/ResetPasswordHeader";
import { PASSWORD_MIN_LENGTH } from "@/lib/password-policy";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(3);
  const busyRef = useRef(false);

  // Countdown for redirect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (success && countdown > 0) {
      interval = setInterval(() => {
        setCountdown((c) => c - 1);
      }, 1000);
    } else if (success && countdown === 0) {
      router.push("/login");
    }
    return () => clearInterval(interval);
  }, [success, countdown, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || success || busyRef.current) return;
    busyRef.current = true;
    setLoading(true);
    setError("");

    if (password.length < PASSWORD_MIN_LENGTH) {
      setError(`La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`);
      busyRef.current = false;
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      busyRef.current = false;
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : "Algo salió mal");

      setSuccess(true);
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
    <ResetPasswordForm
      hasToken={!!token}
      success={success}
      countdown={countdown}
      password={password}
      confirmPassword={confirmPassword}
      loading={loading}
      error={error}
      onPasswordChange={setPassword}
      onConfirmChange={setConfirmPassword}
      onSubmit={handleSubmit}
    />
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50/50 p-4">
      <Card className="w-full max-w-md shadow-xl border-gray-100">
        <ResetPasswordHeader />
        <CardContent className="pt-6">
          <Suspense fallback={<div className="flex justify-center p-4"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
            <ResetPasswordContent />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
