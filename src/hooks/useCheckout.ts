"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CouponMessage } from "@/components/checkout/CheckoutCouponField";
import { loginWithCallback } from "@/lib/safe-callback-url";

export function useCheckout(priceId: string | null, planType: string | null) {
  const [clientSecret, setClientSecret] = useState("");
  const [flowType, setFlowType] = useState<"payment" | "setup">("payment");
  const [errorMessage, setErrorMessage] = useState("");
  const [cardError, setCardError] = useState("");
  const [isTrialEligible, setIsTrialEligible] = useState(false);
  const [subscriptionId, setSubscriptionId] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [couponMessage, setCouponMessage] = useState<CouponMessage | null>(null);
  const [isVerifyingCoupon, setIsVerifyingCoupon] = useState(false);
  const startingRef = useRef(false);
  const couponBusyRef = useRef(false);

  const beginCheckout = useCallback(() => {
    if (!priceId || !planType) {
      setErrorMessage("Datos del plan inválidos.");
      return;
    }
    if (startingRef.current) return;
    startingRef.current = true;

    setErrorMessage("");
    setClientSecret("");

    fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priceId, planType }),
    })
      .then(async (res) => {
        if (res.status === 401) {
          window.location.href = loginWithCallback();
          return null;
        }
        const data = await res.json();
        if (!res.ok) {
          throw new Error(typeof data.error === "string" ? data.error : "Error del servidor");
        }
        return data;
      })
      .then((data) => {
        if (!data) return;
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
      })
      .finally(() => {
        startingRef.current = false;
      });
  }, [priceId, planType]);

  useEffect(() => {
    beginCheckout();
  }, [beginCheckout]);

  const retryAfterCardFailure = (message: string) => {
    setCardError(message);
    beginCheckout();
  };

  const applyCoupon = async () => {
    if (!couponCode || !subscriptionId) return;
    if (isVerifyingCoupon || couponBusyRef.current) return;
    couponBusyRef.current = true;
    setIsVerifyingCoupon(true);
    setCouponMessage(null);

    try {
      const verifyRes = await fetch("/api/stripe/verify-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode }),
      });
      if (verifyRes.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      const verifyData = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok) {
        throw new Error(typeof verifyData.error === "string" ? verifyData.error : "No se pudo verificar el cupón");
      }

      if (!verifyData.valid) {
        throw new Error(verifyData.message || "Cupón inválido");
      }

      const updateRes = await fetch("/api/stripe/update-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // El servidor ya no acepta un id de cupón suelto: revalida el código
        // promocional contra Stripe y de ahí resuelve el cupón.
        body: JSON.stringify({
          subscriptionId: subscriptionId,
          promotionCodeId: verifyData.promotionCodeId,
        }),
      });
      if (updateRes.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      const updateData = await updateRes.json();

      if (!updateRes.ok || updateData.error) {
        throw new Error(typeof updateData.error === "string" ? updateData.error : "Error al aplicar cupón");
      }

      setCouponMessage({ type: "success", text: `¡Descuento aplicado! ${verifyData.discountLabel}` });

      if (updateData.clientSecret) {
        setClientSecret(updateData.clientSecret);
        if (updateData.flowType) {
          setFlowType(updateData.flowType);
        }
        if (updateData.newSubscriptionId) {
          setSubscriptionId(updateData.newSubscriptionId);
        }
      }
    } catch (error: unknown) {
      console.error(error);
      const text = error instanceof Error ? error.message : "Error al aplicar cupón";
      setCouponMessage({ type: "error", text });
    } finally {
      couponBusyRef.current = false;
      setIsVerifyingCoupon(false);
    }
  };

  return {
    clientSecret,
    flowType,
    errorMessage,
    cardError,
    retryAfterCardFailure,
    isTrialEligible,
    subscriptionId,
    couponCode,
    setCouponCode,
    couponMessage,
    isVerifyingCoupon,
    applyCoupon,
  };
}
