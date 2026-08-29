"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2 } from "lucide-react";
import { JobVacancyFields } from "@/components/empleos/JobVacancyFields";
import { JobApplicationFieldsConfig } from "@/components/empleos/JobApplicationFieldsConfig";
import type { JobAppConfig, JobVacancyFormData } from "@/components/empleos/types";

export default function EditarEmpleoPage() {
  const router = useRouter();
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  
  const { data: session, status } = useSession();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Application Configuration State
  const [appConfig, setAppConfig] = useState<JobAppConfig>({
      personal: { nombre: true, telefono: true }, // Defaults
      documentacion: {},
      escolaridad: {},
      empleo: {}
  });

  const [formData, setFormData] = useState<JobVacancyFormData>({
    titulo: "",
    descripcion: "",
    tipoHorario: "Tiempo Completo",
    rangoHoras: "",
    diasLaborales: [] as string[],
    sueldo: ""
  });

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
        router.push("/login");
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
                if (!res.ok) throw new Error("No se pudo cargar la información del empleo");
                const  data = await res.json();
                
                // Parse fields
                let days = [];
                try {
                    days = typeof data.diasLaborales === 'string' ? JSON.parse(data.diasLaborales) : data.diasLaborales;
                } catch (e) { console.error(e) }

                let config = {};
                try {
                    config = typeof data.applicationConfig === 'string' ? JSON.parse(data.applicationConfig) : data.applicationConfig;
                } catch (e) { console.error(e) }

                setFormData({
                    titulo: data.titulo || "",
                    descripcion: data.descripcion || "",
                    tipoHorario: data.tipoHorario || "Tiempo Completo",
                    rangoHoras: data.rangoHoras || "",
                    diasLaborales: Array.isArray(days) ? days : [],
                    sueldo: data.sueldo || ""
                });

                if (config && Object.keys(config).length > 0) {
                     setAppConfig(config as Record<string, Record<string, boolean>>);
                }

            } catch (err) {
                console.error(err);
                setError("Error al cargar datos");
            } finally {
                setIsLoading(false);
            }
        };
        fetchJob();
    }
  }, [status, session, router, id]);

  const toggleFieldConfig = (section: string, field: string) => {
      setAppConfig(prev => ({
          ...prev,
          [section]: {
              ...prev[section],
              [field]: !prev[section]?.[field]
          }
      }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch(`/api/vacantes/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
            ...formData,
            applicationConfig: appConfig
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Error al actualizar empleo");
      }

      // Success
      router.push("/empleos"); // Redirect to job board or profile? User came from Mis Empleos in empleos/page.
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
      return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;
  }

  return (
    <div className="container max-w-2xl mx-auto py-10 px-4">
      <Button 
        variant="ghost" 
        className="mb-6 pl-0 hover:pl-2 transition-all" 
        onClick={() => router.back()}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Volver
      </Button>

      <Card className="border-border/60 shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Editar Oferta de Empleo</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-8">
            {error && (
              <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md">
                {error}
              </div>
            )}

            <JobVacancyFields
              formData={formData}
              onChange={(patch) => setFormData((prev) => ({ ...prev, ...patch }))}
              variant="edit"
            />

            <JobApplicationFieldsConfig
              appConfig={appConfig}
              onToggle={toggleFieldConfig}
            />

            <Button className="w-full mt-4" disabled={isSaving || formData.diasLaborales.length === 0}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando Cambios...
                </>
              ) : (
                "Guardar Cambios"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
