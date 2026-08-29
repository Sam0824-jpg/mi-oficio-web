"use client";

import { APPLICATION_FIELDS } from "@/lib/application-fields";
import type { JobAppConfig } from "./types";

const SECTION_LABELS: Record<string, string> = {
  personal: "Datos Personales",
  documentacion: "Documentación",
  salud: "Salud y Hábitos",
  escolaridad: "Escolaridad",
  empleo: "Experiencia Laboral",
  general: "Datos Económicos",
};

export function JobApplicationFieldsConfig({
  appConfig,
  onToggle,
}: {
  appConfig: JobAppConfig;
  onToggle: (section: string, field: string) => void;
}) {
  return (
    <div className="space-y-6 pt-6 border-t">
      <h3 className="font-semibold text-muted-foreground uppercase text-sm border-b pb-2 mb-4">
        SELECCIONA LOS CAMPOS QUE SERAN OBLIGATORIOS (*)
      </h3>

      <div className="grid gap-6 md:grid-cols-2">
        {Object.entries(APPLICATION_FIELDS).map(([sectionKey, fields]) => (
          <div key={sectionKey} className="space-y-3">
            <h4 className="font-medium text-sm text-primary uppercase tracking-wide">
              {SECTION_LABELS[sectionKey] || sectionKey}
            </h4>
            <div className="space-y-2 bg-secondary/10 p-4 rounded-xl">
              {fields.map((field) => (
                <div key={field.key} className="flex items-center justify-between">
                  <span className="text-sm">{field.label}</span>
                  <div
                    onClick={() => onToggle(sectionKey, field.key)}
                    className={`w-10 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${appConfig[sectionKey]?.[field.key] ? "bg-primary justify-end" : "bg-gray-300 justify-start"}`}
                  >
                    <div className="w-4 h-4 rounded-full bg-white shadow-sm" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
