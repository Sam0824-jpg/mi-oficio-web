"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { toast } from "@/lib/toast";
import type { JobAppConfig } from "@/components/empleos/types";

const EMPTY_CONFIG: JobAppConfig = {
  personal: { nombre: true, telefono: true },
  documentacion: {},
  escolaridad: {},
  empleo: {},
};

export function usePublicarEmpleo() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [appConfig, setAppConfig] = useState<JobAppConfig>(EMPTY_CONFIG);
  const [saveAsDefault, setSaveAsDefault] = useState(false);
  const [oficios, setOficios] = useState<{ id: number; titulo: string }[]>([]);
  const [oficioId, setOficioId] = useState<number | null>(null);

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.push(`/login?callbackUrl=${encodeURIComponent("/profile/publicar-empleo")}`);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (session?.user && (session.user as any).role !== "OWNER") {
      router.push("/");
      return;
    }

    if (session?.user) {
      fetch("/api/users/me")
        .then((res) => res.json())
        .then((data) => {
          if (data.user?.subscriptions) {
            const activePlan = getUserActivePlan(data.user);
            const features = getSubscriptionFeatures(activePlan);

            if (!features.canPostJobs) {
              toast.error("Tu plan no permite publicar empleos. Actualiza tu suscripción para acceder a esta función.");
              router.push("/profile");
              return;
            }
          }
          const list = Array.isArray(data.oficios)
            ? data.oficios.map((o: { id: number; titulo: string }) => ({ id: o.id, titulo: o.titulo }))
            : [];
          setOficios(list);
          if (list.length >= 1) {
            setOficioId((current) => current ?? list[0].id);
          }
        })
        .catch((err) => console.error(err));
    }

    const savedConfig = localStorage.getItem("job_application_config");
    if (savedConfig) {
      try {
        setAppConfig(JSON.parse(savedConfig));
        setSaveAsDefault(true);
      } catch (e) {
        console.error("Error parsing saved config", e);
      }
    }
  }, [status, session, router]);

  return {
    appConfig,
    setAppConfig,
    saveAsDefault,
    setSaveAsDefault,
    oficios,
    oficioId,
    setOficioId,
  };
}
