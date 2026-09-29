"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { hasTrialOrBillingHistory } from "@/lib/trial";
import { FREE_PLANS, resolvePriceId } from "@/lib/plans";
import type { RegisterFormData } from "@/components/register/RegisterAuthStep";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

export function useRegister() {
  const router = useRouter();
  const { data: session, status, update } = useSession();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isTrialEligible, setIsTrialEligible] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<RegisterFormData>({
    name: "",
    email: "",
    password: "",
  });
  const busyRef = useRef(false);

  useEffect(() => {
    if (status !== "authenticated") {
      void fetch("/api/auth/oauth-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "register" }),
      });
    }

    if (status === "authenticated") {
      if (step === 1) {
        setStep(2);
      }
    }
  }, [status, step]);

  useEffect(() => {
    if (status !== "authenticated") return;

    let cancelled = false;
    fetch("/api/users/me", { cache: "no-store" })
      .then((res) => {
        if (res.status === 401) {
          router.push(loginWithCallback("/register"));
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((data) => {
        if (cancelled || !data?.user) return;
        if (data.user.onboardingComplete) {
          router.replace("/profile");
          return;
        }
        setIsTrialEligible(!hasTrialOrBillingHistory(data.user.subscriptions));
      })
      .catch(() => {
        // Si falla, el servidor de checkout sigue siendo la autoridad.
      });
    return () => {
      cancelled = true;
    };
  }, [status, router]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.id]: e.target.value,
    });
  };

  const submitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || busyRef.current) return;
    busyRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, role: "USER" }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "Error al registrarse");
      }

      const loginRes = await signIn("credentials", {
        redirect: false,
        email: formData.email,
        password: formData.password,
      });

      if (loginRes?.ok && !loginRes.error) {
        setStep(2);
      } else {
        toast.error("Tu cuenta se creó, pero no pudimos iniciar sesión. Entra con tu correo.");
        router.push(loginWithCallback("/register"));
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Ocurrió un error";
      setError(message);
      toast.error(message);
    } finally {
      busyRef.current = false;
      setIsLoading(false);
    }
  };

  const selectRole = async (selectedRole: "USER" | "OWNER") => {
    if (selectedRole === "OWNER") {
      setStep(3);
      return;
    }

    // Solo aquí se cierra el alta como cliente. Atrás desde el plan o el
    // checkout no llama esto.
    if (busyRef.current) return;
    busyRef.current = true;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/users/complete-onboarding", { method: "POST" });
      if (res.status === 401) {
        router.push(loginWithCallback("/register"));
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(typeof data.error === "string" ? data.error : "No se pudo crear la cuenta de cliente.");
      }
      await update();
      window.location.href = "/profile";
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Ocurrió un error";
      setError(message);
      toast.error(message);
      setIsLoading(false);
      busyRef.current = false;
    }
  };

  const selectPlan = async (planType: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      if (FREE_PLANS.has(planType)) {
        const res = await fetch("/api/users/upgrade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            planType,
          }),
        });

        if (res.status === 401) {
          router.push(loginWithCallback("/register"));
          return;
        }
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(typeof data.error === "string" ? data.error : "Error al actualizar el plan");
        }

        await update();
        window.location.href = "/profile";
        return;
      }

      const priceId = resolvePriceId(planType);

      if (!priceId) throw new Error("Error de configuración de pagos");

      window.location.href = `/checkout?priceId=${priceId}&planType=${planType}`;
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : "Error al procesar la selección";
      setError(message);
      toast.error(message);
      setIsLoading(false);
      busyRef.current = false;
    }
  };

  return {
    session,
    status,
    step,
    setStep,
    isTrialEligible,
    isLoading,
    error,
    setError,
    formData,
    handleInputChange,
    submitAuth,
    selectRole,
    selectPlan,
  };
}
