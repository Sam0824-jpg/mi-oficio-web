"use client";

import { useEffect, useRef, useState } from "react";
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
  const busyRef = useRef(false);

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async (): Promise<{ user?: SuscripcionUser } | null> => {
      const res = await fetch("/api/users/me", { cache: "no-store" });
      if (!res.ok) {
        if (res.status === 401 || res.status === 404) {
          router.push(loginWithCallback());
          return null;
        }
        const data = await res.json().catch(() => ({}));
        throw new Error(typeof data.error === "string" ? data.error : "No se pudo cargar la información de suscripción.");
      }
      return res.json();
    };

    const init = async () => {
      try {
        const data = await fetchProfile();
        if (!data || !isMounted) return;

        const params = new URLSearchParams(window.location.search);
        const justReturnedFromCheckout = params.get("success") === "true";

        if (isMounted) {
          setUser(data.user ?? null);
          setLoading(false);
        }

        const needsSync = justReturnedFromCheckout ||
          data.user?.subscriptions?.some((s) => s.status === "incomplete");

        if (needsSync) {
          console.log("[SUSCRIPCION] Syncing with Stripe (needed)...");
          try {
            const syncRes = await fetch("/api/stripe/sync", { method: "POST" });
            if (syncRes.status === 401) {
              router.push(loginWithCallback("/suscripcion"));
              return;
            }
            if (!syncRes.ok) {
              const syncData = await syncRes.json().catch(() => ({}));
              throw new Error(typeof syncData.error === "string" ? syncData.error : "No pudimos actualizar tu suscripción. Reintenta.");
            }

            const refreshed = await fetchProfile();
            if (!refreshed || !isMounted) return;

            const stillIncomplete = refreshed.user?.subscriptions?.some(
              (s) => s.status === "incomplete"
            );
            if (stillIncomplete) {
              const forceRes = await fetch("/api/stripe/force-sync", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({}),
              });
              if (forceRes.status === 401) {
                router.push(loginWithCallback("/suscripcion"));
                return;
              }
              if (!forceRes.ok) {
                const forceData = await forceRes.json().catch(() => ({}));
                throw new Error(typeof forceData.error === "string" ? forceData.error : "No pudimos actualizar tu suscripción. Reintenta.");
              }
              const final = await fetchProfile();
              if (final && isMounted) setUser(final.user ?? null);
            } else {
              if (isMounted) setUser(refreshed.user ?? null);
            }
          } catch (syncErr) {
            console.warn("[SUSCRIPCION] Sync warning:", syncErr);
            if (isMounted) {
              toast.error(syncErr instanceof Error ? syncErr.message : "No pudimos actualizar tu suscripción. Reintenta.");
            }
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
    if (busyRef.current) return;
    busyRef.current = true;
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

        if (res.status === 401) {
          router.push(loginWithCallback("/suscripcion"));
          return;
        }
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(typeof data.error === "string" ? data.error : "Error al actualizar plan");
        }

        window.location.href = "/profile/complete";
      }
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : "Hubo un error al seleccionar el plan.");
      setLoading(false);
      busyRef.current = false;
    }
  };

  const cancelSubscription = async () => {
    if (isCancelling || busyRef.current) return;
    busyRef.current = true;
    setIsCancelling(true);
    try {
      const res = await fetch("/api/stripe/cancel", { method: "POST" });
      if (res.status === 401) {
        router.push(loginWithCallback("/suscripcion"));
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(typeof data.error === "string" ? data.error : "Error al cancelar");
      }

      setCancelSuccess(true);
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : "No se pudo cancelar la suscripción. Intenta nuevamente.");
      setIsCancelling(false);
      busyRef.current = false;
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
