"use client";

import { useEffect, useState } from "react";

export function useCheckout(priceId: string | null, planType: string | null) {
  const [clientSecret, setClientSecret] = useState("");
  const [flowType, setFlowType] = useState<"payment" | "setup">("payment");
  const [errorMessage, setErrorMessage] = useState("");
  const [isTrialEligible, setIsTrialEligible] = useState(false);
  const [subscriptionId, setSubscriptionId] = useState<string | null>(null);

  useEffect(() => {
    if (!priceId || !planType) {
      setErrorMessage("Datos del plan inválidos.");
      return;
    }

    fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priceId, planType }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Error del servidor");
        }
        return data;
      })
      .then((data) => {
        if (data.clientSecret) {
          setClientSecret(data.clientSecret);
          if (data.flowType) setFlowType(data.flowType);
          if (data.subscriptionId) setSubscriptionId(data.subscriptionId);
          setIsTrialEligible(data.isTrialEligible);
        } else {
          setErrorMessage("No se pudo iniciar la sesión de pago.");
        }
      })
      .catch((err) => {
        console.error(err);
        setErrorMessage(err.message || "Error de conexión con el servidor.");
      });
  }, [priceId, planType]);

  return {
    clientSecret,
    setClientSecret,
    flowType,
    setFlowType,
    errorMessage,
    isTrialEligible,
    subscriptionId,
    setSubscriptionId,
  };
}
