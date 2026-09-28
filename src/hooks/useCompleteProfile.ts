"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { ProfileCategory as Category } from "@/components/profile/category-types";
import { getUserActivePlan } from "@/lib/permissions";
import { loginWithCallback } from "@/lib/safe-callback-url";

export function useCompleteProfile() {
  const router = useRouter();
  const { status } = useSession();
  const [isLoading, setIsLoading] = useState(true);
  const [userPlan, setUserPlan] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [availableGroups, setAvailableGroups] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push(loginWithCallback());
      return;
    }

    const fetchData = async () => {
      try {
        const userRes = await fetch("/api/users/me");
        if (userRes.status === 401) {
          router.push(loginWithCallback());
          return;
        }
        if (!userRes.ok) {
          const data = await userRes.json().catch(() => ({}));
          setError(typeof data.error === "string" ? data.error : "No se pudo cargar tu perfil.");
          return;
        }
        const userData = await userRes.json();

        if (userData.user) {
          const isOwner = userData.user.role === "OWNER";
          const onboardingDone = userData.user.onboardingComplete !== false;
          // El plan gratis es una membresía válida. Solo se manda a
          // suscripción a quien aún no cerró el alta como profesional.
          if (!isOwner || !onboardingDone) {
            router.replace(onboardingDone ? "/profile" : "/register");
            return;
          }

          setUserPlan(getUserActivePlan(userData.user));
        }

        const catRes = await fetch("/api/categories");
        if (!catRes.ok) {
          const data = await catRes.json().catch(() => ({}));
          setError(typeof data.error === "string" ? data.error : "No se pudieron cargar las categorías.");
          return;
        }
        const catData = await catRes.json();
        if (Array.isArray(catData)) {
          const availableCategories = catData.filter((c: Category) => c.slug !== "mi-mercadito");
          setCategories(availableCategories);
          const groups = Array.from(new Set(availableCategories.map((c) => c.group).filter(Boolean))) as string[];
          groups.sort((a, b) => a.localeCompare(b));
          setAvailableGroups(groups);
        }
      } catch (error) {
        console.error("Error loading initial data", error);
        setError("No se pudo cargar el formulario.");
      } finally {
        setIsLoading(false);
      }
    };

    if (status === "authenticated") {
      fetchData();
    }
  }, [status, router]);

  return {
    status,
    isLoading,
    error,
    userPlan,
    categories,
    setCategories,
    availableGroups,
  };
}
