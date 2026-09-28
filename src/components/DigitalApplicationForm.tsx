"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Accordion } from "@/components/ui/accordion";
import { Loader2, Save } from "lucide-react";
import { PersonalSection } from "@/components/empleos/application/PersonalSection";
import { DocsSection } from "@/components/empleos/application/DocsSection";
import { SchoolSection } from "@/components/empleos/application/SchoolSection";
import { WorkSection } from "@/components/empleos/application/WorkSection";
import { HealthSection } from "@/components/empleos/application/HealthSection";
import {
  INITIAL_APPLICATION_FORM,
  type ApplicationFormData,
} from "@/components/empleos/application/types";

interface DigitalApplicationFormProps {
  onSubmit: (data: ApplicationFormData, fileUrl: string | null) => void;
  isLoading: boolean;
  config?: Record<string, Record<string, boolean>> | null;
}

export function DigitalApplicationForm({ onSubmit, isLoading, config }: DigitalApplicationFormProps) {
  const [formData, setFormData] = useState<ApplicationFormData>(INITIAL_APPLICATION_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveForFuture, setSaveForFuture] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("saved_application_form");
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved);
      setFormData((prev) => ({ ...prev, ...parsed }));
    } catch (e) {
      console.error("Error parsing saved form data", e);
    }
  }, []);

  const isRequired = (section: string, field: string) => {
    if (!config) {
      if (section === "personal" && (field === "nombre" || field === "telefono")) return true;
      return false;
    }
    return !!config[section]?.[field];
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    let isValid = true;

    ["personal", "documentacion"].forEach((section) => {
      if (config?.[section]) {
        Object.keys(config[section]).forEach((field) => {
          if (config[section][field]) {
            const val = (formData as unknown as Record<string, Record<string, string>>)[section][field];
            if (!val || val.trim() === "") {
              newErrors[`${section}.${field}`] = "Campo obligatorio";
              isValid = false;
            }
          }
        });
      }
    });

    if (config?.escolaridad?.ultimoGrado) {
      const hasSchool = Object.values(formData.escolaridad).some((s) => s.nombre.trim() !== "");
      if (!hasSchool) {
        newErrors["escolaridad.general"] = "Se requiere información escolar";
        isValid = false;
      }
    }

    if (config?.empleo?.experiencia) {
      const hasJob = Object.values(formData.empleo).some((j) => j.compania.trim() !== "");
      if (!hasJob) {
        newErrors["empleo.general"] = "Se requiere experiencia laboral";
        isValid = false;
      }
    } else {
      if (!formData.personal.nombre) {
        newErrors["personal.nombre"] = "Obligatorio";
        isValid = false;
      }
      if (!formData.personal.telefono) {
        newErrors["personal.telefono"] = "Obligatorio";
        isValid = false;
      }
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = () => {
    if (isLoading) return;
    if (!validate()) return;
    // Nombre, teléfono e historial laboral no se quedan en el dispositivo
    // después de enviar: en un equipo compartido el siguiente usuario los leía.
    localStorage.removeItem("saved_application_form");
    if (saveForFuture) {
      localStorage.setItem("saved_application_form", JSON.stringify(formData));
    }
    onSubmit(formData, null);
  };

  const handleChange = (section: string, field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...(prev as unknown as Record<string, Record<string, string>>)[section],
        [field]: value,
      },
    }));
    if (errors[`${section}.${field}`]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[`${section}.${field}`];
        return next;
      });
    }
  };

  const handleDeepChange = (section: string, subsection: string, field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...(prev as unknown as Record<string, Record<string, unknown>>)[section],
        [subsection]: {
          ...((prev as unknown as Record<string, Record<string, Record<string, string>>>)[section][subsection]),
          [field]: value,
        },
      },
    }));
  };

  const sectionProps = {
    formData,
    errors,
    isRequired,
    onChange: handleChange,
    onDeepChange: handleDeepChange,
    config,
  };

  return (
    <div className="space-y-6">
      <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 mb-6">
        <h3 className="font-semibold text-primary mb-1">Solicitud de Empleo Digital</h3>
        <p className="text-sm text-muted-foreground">Llena los campos a continuación. Puedes dejar en blanco los que no apliquen.</p>
      </div>

      <Accordion type="single" collapsible defaultValue="personal" className="w-full">
        <PersonalSection {...sectionProps} />
        <DocsSection {...sectionProps} />
        <SchoolSection {...sectionProps} />
        <WorkSection {...sectionProps} />
        <HealthSection {...sectionProps} />
      </Accordion>

      <div className="pt-4 flex items-center space-x-2">
        <input
          type="checkbox"
          id="save-future"
          checked={saveForFuture}
          onChange={(e) => setSaveForFuture(e.target.checked)}
          className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
        />
        <Label htmlFor="save-future" className="text-sm font-medium cursor-pointer">
          Guardar esta información para mis futuras postulaciones
        </Label>
      </div>

      <div className="pt-2">
        <Button onClick={handleSubmit} className="w-full h-12 text-lg" disabled={isLoading}>
          {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Save className="mr-2 h-5 w-5" />}
          Enviar Solicitud Digital
        </Button>
      </div>
    </div>
  );
}
