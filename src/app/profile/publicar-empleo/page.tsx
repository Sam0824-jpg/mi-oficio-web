"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2 } from "lucide-react";
import { JobVacancyFields } from "@/components/empleos/JobVacancyFields";
import { JobApplicationFieldsConfig } from "@/components/empleos/JobApplicationFieldsConfig";
import type { JobVacancyFormData } from "@/components/empleos/types";
import { usePublicarEmpleo } from "@/hooks/usePublicarEmpleo";

export default function PublicarEmpleoPage() {
  const router = useRouter();
  const { appConfig, setAppConfig, saveAsDefault, setSaveAsDefault } = usePublicarEmpleo();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
            applicationConfig: appConfig
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Error al publicar empleo");
      }

      router.push("/empleos");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setIsLoading(false);
    }
  };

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
          <CardTitle className="text-2xl font-bold">Publicar Oferta de Empleo</CardTitle>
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

            <Button className="w-full mt-4" disabled={isLoading || formData.diasLaborales.length === 0}>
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
