"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { JobAppConfig, JobVacancyFormData } from "@/components/empleos/types";
import { loginWithCallback } from "@/lib/safe-callback-url";
import { toast } from "@/lib/toast";

const EMPTY_FORM: JobVacancyFormData = {
  titulo: "",
  descripcion: "",
  tipoHorario: "Tiempo Completo",
  rangoHoras: "",
  diasLaborales: [],
  sueldo: "",
};

const EMPTY_CONFIG: JobAppConfig = {
  personal: { nombre: true, telefono: true },
  documentacion: {},
  escolaridad: {},
  empleo: {},
};

export function useEditarEmpleo(id: string | undefined) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [appConfig, setAppConfig] = useState<JobAppConfig>(EMPTY_CONFIG);
  const [formData, setFormData] = useState<JobVacancyFormData>(EMPTY_FORM);

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.push(loginWithCallback());
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (session?.user && (session.user as any).role !== "OWNER") {
      router.push("/");
      return;
    }

    if (id) {
      const fetchJob = async () => {
        try {
          const res = await fetch(`/api/vacantes/${id}`);
          if (res.status === 401) {
            router.push(loginWithCallback());
            return;
          }
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(typeof data.error === "string" ? data.error : "No se pudo cargar la información del empleo");
          }

          let days = [];
          try {
            days = typeof data.diasLaborales === "string" ? JSON.parse(data.diasLaborales) : data.diasLaborales;
          } catch (e) {
            console.error(e);
          }

          let config = {};
          try {
            config = typeof data.applicationConfig === "string" ? JSON.parse(data.applicationConfig) : data.applicationConfig;
          } catch (e) {
            console.error(e);
          }

          setFormData({
            titulo: data.titulo || "",
            descripcion: data.descripcion || "",
            tipoHorario: data.tipoHorario || "Tiempo Completo",
            rangoHoras: data.rangoHoras || "",
            diasLaborales: Array.isArray(days) ? days : [],
            sueldo: data.sueldo || "",
          });

          if (config && Object.keys(config).length > 0) {
            setAppConfig(config as Record<string, Record<string, boolean>>);
          }
        } catch (err) {
          console.error(err);
          const message = err instanceof Error ? err.message : "Error al cargar datos";
          setError(message);
          toast.error(message);
        } finally {
          setIsLoading(false);
        }
      };
      fetchJob();
    }
  }, [status, session, router, id]);

  return {
    isLoading,
    error,
    setError,
    formData,
    setFormData,
    appConfig,
    setAppConfig,
  };
}
