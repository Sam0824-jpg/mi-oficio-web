"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { hasTrialOrBillingHistory } from "@/lib/trial";

export function useRegister() {
  const { data: session, status } = useSession();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isTrialEligible, setIsTrialEligible] = useState(true);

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

  return {
    session,
    status,
    step,
    setStep,
    isTrialEligible,
  };
}
