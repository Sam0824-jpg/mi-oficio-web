"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { hasTrialOrBillingHistory } from "@/lib/trial";
import { FREE_PLANS, resolvePriceId } from "@/lib/plans";

export function useRegister() {
  const { data: session, status } = useSession();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isTrialEligible, setIsTrialEligible] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.user) return;
        setIsTrialEligible(!hasTrialOrBillingHistory(data.user.subscriptions));
      })
      .catch(() => {
        // Si falla, el servidor de checkout sigue siendo la autoridad.
      });
    return () => {
      cancelled = true;
    };
  }, [status]);

  const selectPlan = async (planType: string) => {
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

        if (!res.ok) throw new Error("Error al actualizar el plan");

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
      setIsLoading(false);
    }
  };

  return {
    session,
    status,
    step,
    setStep,
    isTrialEligible,
    isLoading,
    setIsLoading,
    error,
    setError,
    selectPlan,
  };
}
