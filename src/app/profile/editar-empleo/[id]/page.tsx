"use client";

import { useState, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { JobVacancyFields } from "@/components/empleos/JobVacancyFields";
import { JobApplicationFieldsConfig } from "@/components/empleos/JobApplicationFieldsConfig";
import { EditarEmpleoHeader, EditarEmpleoLoading, EditarEmpleoNav } from "@/components/empleos/EditarEmpleoChrome";
import { useEditarEmpleo } from "@/hooks/useEditarEmpleo";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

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
  const busyRef = useRef(false);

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
    if (isSaving || busyRef.current) return;
    busyRef.current = true;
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

      if (res.status === 401) {
        router.push(loginWithCallback());
        return;
      }
      if (!res.ok) {
        const data = await res.json();
        throw new Error(typeof data.error === "string" ? data.error : "Error al actualizar empleo");
      }

      router.push("/empleos");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error desconocido";
      setError(message);
      toast.error(message);
    } finally {
      busyRef.current = false;
      setIsSaving(false);
    }
  };

  if (isLoading) {
      return <EditarEmpleoLoading />;
  }

  return (
    <div className="container max-w-2xl mx-auto py-10 px-4">
      <EditarEmpleoNav onBack={() => router.back()} />

      <Card className="border-border/60 shadow-lg">
        <EditarEmpleoHeader />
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
