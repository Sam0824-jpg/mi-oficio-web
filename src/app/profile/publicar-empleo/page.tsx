"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { JobVacancyFields } from "@/components/empleos/JobVacancyFields";
import { JobApplicationFieldsConfig } from "@/components/empleos/JobApplicationFieldsConfig";
import { PublicarEmpleoHeader, PublicarEmpleoNav } from "@/components/empleos/PublicarEmpleoChrome";
import type { JobVacancyFormData } from "@/components/empleos/types";
import { usePublicarEmpleo } from "@/hooks/usePublicarEmpleo";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

export default function PublicarEmpleoPage() {
  const router = useRouter();
  const { appConfig, setAppConfig, saveAsDefault, setSaveAsDefault, oficios, oficioId, setOficioId, loadError } = usePublicarEmpleo();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  const [formData, setFormData] = useState<JobVacancyFormData>({
    titulo: "",
    descripcion: "",
    tipoHorario: "Tiempo Completo",
    rangoHoras: "",
    diasLaborales: [],
    sueldo: ""
  });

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
    if (isLoading || busyRef.current) return;
    if (!oficioId) {
      setError("Elige un perfil para publicar el empleo.");
      return;
    }
    busyRef.current = true;
    setIsLoading(true);
    setError(null);

    if (saveAsDefault) {
        localStorage.setItem("job_application_config", JSON.stringify(appConfig));
    }

    try {
      const res = await fetch("/api/vacantes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
            ...formData,
            oficioId,
            applicationConfig: appConfig
        }),
      });

      if (res.status === 401) {
        router.push(loginWithCallback("/profile/publicar-empleo"));
        return;
      }
      if (!res.ok) {
        const data = await res.json();
        throw new Error(typeof data.error === "string" ? data.error : "Error al publicar empleo");
      }

      router.push("/empleos");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error desconocido";
      setError(message);
      toast.error(message);
    } finally {
      busyRef.current = false;
      setIsLoading(false);
    }
  };

  return (
    <div className="container max-w-2xl mx-auto py-10 px-4">
      <PublicarEmpleoNav onBack={() => router.back()} />

      <Card className="border-border/60 shadow-lg">
        <PublicarEmpleoHeader />
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-8">
            {loadError && (
              <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md">
                No se pudieron cargar tus perfiles. Recarga la página.
              </div>
            )}
            {error && (
              <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md">
                {error}
              </div>
            )}

            {oficios.length > 1 && (
              <div className="space-y-2">
                <label htmlFor="oficioId" className="text-sm font-medium">
                  Publicar como
                </label>
                <select
                  id="oficioId"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  value={oficioId ?? ""}
                  onChange={(e) => setOficioId(Number(e.target.value))}
                  required
                >
                  {oficios.map((oficio) => (
                    <option key={oficio.id} value={oficio.id}>
                      {oficio.titulo}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <JobVacancyFields
              formData={formData}
              onChange={(patch) => setFormData((prev) => ({ ...prev, ...patch }))}
              variant="publish"
            />

            <JobApplicationFieldsConfig
              appConfig={appConfig}
              onToggle={toggleFieldConfig}
            />

            <div className="flex items-center gap-2 mt-8">
                <input 
                    type="checkbox" 
                    id="saveDefault"
                    checked={saveAsDefault}
                    onChange={(e) => setSaveAsDefault(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
                <label htmlFor="saveDefault" className="text-sm text-muted-foreground cursor-pointer select-none">
                    Guardar para futuros empleos
                </label>
            </div>

            <Button className="w-full mt-4" disabled={isLoading || !oficioId || formData.diasLaborales.length === 0}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Publicando...
                </>
              ) : (
                "Publicar Empleo"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
