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

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push(loginWithCallback());
      return;
    }

    const fetchData = async () => {
      try {
        const userRes = await fetch("/api/users/me");
        const userData = await userRes.json();

        if (userData.user) {
          const resolvedPlan = getUserActivePlan(userData.user);
          const isFreePlan = resolvedPlan === "PROFESSIONAL_FREE" || resolvedPlan === "MERCADITO_FREE";

          const params = new URLSearchParams(window.location.search);
          const isOptimisticSuccess = params.get("success") === "true";

          if (isFreePlan && !isOptimisticSuccess) {
            console.log("[COMPLETE] Sin suscripción válida. Redirigiendo...");
            router.push("/suscripcion");
            return;
          }

          setUserPlan(resolvedPlan);
        }

        const catRes = await fetch("/api/categories");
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
        router.push("/profile");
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
    userPlan,
    categories,
    setCategories,
    availableGroups,
  };
}
