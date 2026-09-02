"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { resolvePriceId } from "@/lib/plans";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

export interface SuscripcionUser {
  id: number;
  email: string;
  role: string;
  subscriptions?: {
    id: number;
    planType: string;
    status: "active" | "inactive" | "cancelled" | "canceled" | "trialing" | "incomplete" | "past_due" | "unpaid";
    currentPeriodEnd?: string;
    createdAt?: string;
    cancelAtPeriodEnd?: boolean;
    graceDeadline?: string | null;
    graceNotified?: boolean;
    trialUsed?: boolean;
  }[];
}

export function useSuscripcion() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<SuscripcionUser | null>(null);
  const [error, setError] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelSuccess, setCancelSuccess] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async (): Promise<{ user?: SuscripcionUser } | null> => {
      const res = await fetch("/api/users/me", { cache: "no-store" });
      if (!res.ok) {
        if (res.status === 401 || res.status === 404) {
          router.push(loginWithCallback());
          return null;
        }
        throw new Error("No se pudo cargar la información de suscripción.");
      }
      return res.json();
    };

    const init = async () => {
      try {
        const data = await fetchProfile();
        if (!data || !isMounted) return;

        const params = new URLSearchParams(window.location.search);
        const isOptimisticSuccess = params.get("success") === "true";
        const optimisticPlanType = params.get("planType");

        let userData = data.user;

        if (isOptimisticSuccess && optimisticPlanType && userData?.subscriptions) {
          const subs = userData.subscriptions;
          const top = subs[0];
          userData = {
            ...userData,
            subscriptions: [{
              ...(top || {}),
              id: top?.id || 0,
              planType: optimisticPlanType,
              status: "active",
              currentPeriodEnd: top?.currentPeriodEnd || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
              createdAt: top?.createdAt || new Date().toISOString(),
              cancelAtPeriodEnd: false,
            }],
          };
        }

        if (isMounted) {
          setUser(userData ?? null);
          setLoading(false);
        }

        const needsSync = isOptimisticSuccess ||
          data.user?.subscriptions?.some((s) => s.status === "incomplete");

        if (needsSync) {
          console.log("[SUSCRIPCION] Syncing with Stripe (needed)...");
          try {
            await fetch("/api/stripe/sync", { method: "POST" });

            const refreshed = await fetchProfile();
            if (!refreshed || !isMounted) return;

            const stillIncomplete = refreshed.user?.subscriptions?.some(
              (s) => s.status === "incomplete"
            );
            if (stillIncomplete) {
              console.log("[SUSCRIPCION] Still incomplete, running force-sync...");
              await fetch("/api/stripe/force-sync", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({}),
              });
              const final = await fetchProfile();
              if (final && isMounted) setUser(final.user ?? null);
            } else {
              if (isMounted) setUser(refreshed.user ?? null);
            }
          } catch (syncErr) {
            console.warn("[SUSCRIPCION] Sync warning:", syncErr);
          }
        }
      } catch (err: unknown) {
        console.error(err);
        if (isMounted) {
          const message = err instanceof Error ? err.message : "Error de conexión.";
          setError(message);
          setLoading(false);
        }
      }
    };

    init();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const selectPlan = async (planType: string) => {
    setLoading(true);
    try {
      const priceId =
        planType === "PROFESSIONAL_BASIC" || planType === "PROFESSIONAL_PREMIUM"
          ? resolvePriceId(planType)
          : null;

      if (priceId) {
        window.location.href = `/checkout?priceId=${priceId}&planType=${planType}`;
      } else {
        const res = await fetch("/api/users/upgrade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ planType }),
        });

        if (!res.ok) throw new Error("Error al actualizar plan");

        window.location.href = "/profile/complete";
      }
    } catch (err) {
      console.error(err);
      toast.error("Hubo un error al seleccionar el plan.");
      setLoading(false);
    }
  };

  const cancelSubscription = async () => {
    setIsCancelling(true);
    try {
      const res = await fetch("/api/stripe/cancel", { method: "POST" });
      if (!res.ok) throw new Error("Error al cancelar");

      setCancelSuccess(true);
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (err) {
      console.error(err);
      toast.error("No se pudo cancelar la suscripción. Intenta nuevamente.");
      setIsCancelling(false);
      setShowCancelDialog(false);
    }
  };

  return {
    loading,
    user,
    error,
    isCancelling,
    showCancelDialog,
    cancelSuccess,
    selectPlan,
    cancelSubscription,
    requestCancel: () => setShowCancelDialog(true),
    closeCancelDialog: () => setShowCancelDialog(false),
  };
}
