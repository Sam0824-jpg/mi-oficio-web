"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2 } from "lucide-react";
import { JobVacancyFields } from "@/components/empleos/JobVacancyFields";
import { JobApplicationFieldsConfig } from "@/components/empleos/JobApplicationFieldsConfig";
import { useEditarEmpleo } from "@/hooks/useEditarEmpleo";

export default function EditarEmpleoPage() {
  const router = useRouter();
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  const {
    isLoading,
    error,
    setError,
    formData,
    setFormData,
    appConfig,
    setAppConfig,
  } = useEditarEmpleo(id);

  const [isSaving, setIsSaving] = useState(false);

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

      router.push("/empleos");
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
