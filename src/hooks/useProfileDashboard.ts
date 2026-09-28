"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { type OficioProfile } from "@/components/OficioDashboard";
import { loginWithCallback } from "@/lib/safe-callback-url";
import { toast } from "@/lib/toast";

export interface DashboardUser {
  id: number;
  name: string;
  email: string;
  role: string;
  onboardingComplete?: boolean;
  createdAt: string;
  subscriptions?: {
    id: number;
    planType: string;
    status: "active" | "inactive" | "cancelled" | "trialing" | "incomplete" | "past_due" | "unpaid";
    startDate: string;
    endDate: string;
    currentPeriodEnd?: string | null;
    cancelAtPeriodEnd?: boolean;
  }[];
}

export function useProfileDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [oficios, setOficios] = useState<OficioProfile[]>([]);
  const [selectedOficioId, setSelectedOficioId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isJustSubscribed, setIsJustSubscribed] = useState(false);

  const getEffectiveActiveSubscription = () => {
    if (!user || !user.subscriptions || user.subscriptions.length === 0) return null;

    const now = new Date();

    const sorted = [...user.subscriptions].sort((a: any, b: any) => {
      const PRIORITY: Record<string, number> = {
        MERCADITO_PLUS: 50,
        PROFESSIONAL_PREMIUM: 40,
        MERCADITO_PREMIUM: 50,
        MERCADITO_BASIC: 10,
        PROFESSIONAL_BASIC: 20,
        MERCADITO_FREE: 10,
        PROFESSIONAL_FREE: 0,
      };
      const priorityA = PRIORITY[a.planType] || 0;
      const priorityB = PRIORITY[b.planType] || 0;
      if (priorityA !== priorityB) return priorityB - priorityA;

      const getStatusScore = (s: any) => {
        const notExpired = !s.currentPeriodEnd || new Date(s.currentPeriodEnd) > now;
        if ((s.status === "active" || s.status === "trialing") && notExpired) return 20;
        return 0;
      };
      const scoreA = getStatusScore(a);
      const scoreB = getStatusScore(b);
      if (scoreA !== scoreB) return scoreB - scoreA;

      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();
      return dateB - dateA;
    });

    return sorted[0];
  };

  const selectedSub = getEffectiveActiveSubscription();
  const activePlan = selectedSub ? selectedSub.planType : "PROFESSIONAL_FREE";
  const effectivePlan = activePlan;

  const now = typeof window !== "undefined" ? new Date() : new Date();
  const isStatusActive = !!(
    selectedSub &&
    (selectedSub.status === "active" || selectedSub.status === "trialing") &&
    (!selectedSub.currentPeriodEnd || new Date(selectedSub.currentPeriodEnd) > now)
  );

  const hasMercaditoSub = user?.subscriptions?.some((s) => s.planType.includes("MERCADITO"));
  const isMercaditoUser = !!(effectivePlan && (effectivePlan.includes("MERCADITO") || hasMercaditoSub || (oficios.length > 0 && oficios.every((o) => o.categories.some((c) => c.slug === "mi-mercadito")))));

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("success")) {
      setIsJustSubscribed(true);
    }
  }, []);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const isSuccess = params.get("success") === "true";

        if (isSuccess) {
          try {
            const syncRes = await fetch("/api/stripe/sync", { method: "POST" });
            if (syncRes.status === 401) {
              router.push(loginWithCallback());
              return;
            }
            if (!syncRes.ok) {
              const data = await syncRes.json().catch(() => ({}));
              toast.error(typeof data.error === "string" ? data.error : "No pudimos confirmar tu pago. Actualiza la página en unos segundos.");
            }
          } catch {
            toast.error("No pudimos confirmar tu pago. Actualiza la página en unos segundos.");
          }
        }

        const res = await fetch("/api/users/me", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();

          if (data.user && data.user.onboardingComplete === false) {
            router.replace("/register");
            return;
          }

          setUser(data.user);
          if (data.oficios && data.oficios.length > 0) {
            setOficios(data.oficios);
            setSelectedOficioId(data.oficios[0].id);
          }
        } else {
          if (res.status === 401) {
            router.push(loginWithCallback());
          } else {
            const data = await res.json().catch(() => ({}));
            setError(typeof data.error === "string" ? data.error : "No se pudo cargar tu perfil.");
          }
        }
      } catch (err) {
        console.error(err);
        setError("Error de conexión.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [router]);

  const handleOficioUpdate = (updatedOficio: OficioProfile) => {
    setOficios((prev) => prev.map((o) => (o.id === updatedOficio.id ? updatedOficio : o)));
  };

  return {
    user,
    oficios,
    setOficios,
    selectedOficioId,
    setSelectedOficioId,
    loading,
    error,
    isJustSubscribed,
    selectedSub,
    activePlan,
    effectivePlan,
    isStatusActive,
    isMercaditoUser,
    handleOficioUpdate,
  };
}
