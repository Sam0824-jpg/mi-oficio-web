"use client";

import { Input } from "@/components/ui/input";
import { Clock, Calendar, DollarSign } from "lucide-react";
import { DAYS_OF_WEEK } from "@/lib/application-fields";
import type { JobVacancyFormData } from "./types";

const HORARIO_TIPOS = ["Tiempo Completo", "Medio Tiempo", "Rango de Horas"];

export function JobVacancyFields({
  formData,
  onChange,
  variant,
}: {
  formData: JobVacancyFormData;
  onChange: (patch: Partial<JobVacancyFormData>) => void;
  variant: "publish" | "edit";
}) {
  const [start = "", end = ""] = formData.rangoHoras.split(" - ");

  const toggleDay = (day: string) => {
    const days = formData.diasLaborales.includes(day)
      ? formData.diasLaborales.filter((d) => d !== day)
      : [...formData.diasLaborales, day];
    onChange({ diasLaborales: days });
  };

  const compactTimes = variant === "publish";

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold border-b pb-2">Detalles de la Vacante</h3>

      <div className="space-y-2">
        <label htmlFor="titulo" className="text-sm font-medium">
          Puesto Solicitado (Lo que buscas)
        </label>
        <Input
          id="titulo"
          placeholder="Ej. Ayudante de Carpintería"
          value={formData.titulo}
          onChange={(e) => onChange({ titulo: e.target.value })}
          required
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="descripcion" className="text-sm font-medium">
          Descripción Breve
        </label>
        <textarea
          id="descripcion"
          className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="Describe las responsabilidades y requisitos..."
          value={formData.descripcion}
          onChange={(e) => onChange({ descripcion: e.target.value })}
          required
        />
      </div>

      <div className="space-y-4">
        <label className="text-sm font-medium flex items-center gap-2 text-gray-700">
          <Clock className="h-4 w-4 text-primary" /> Horario
        </label>
        <div className="flex flex-wrap gap-3">
          {HORARIO_TIPOS.map((tipo) => (
            <button
              type="button"
              key={tipo}
              className={`px-3 py-2 rounded-full text-xs font-medium transition-all duration-200 border ${
                formData.tipoHorario === tipo
                  ? "bg-primary text-primary-foreground border-primary shadow-md"
                  : "bg-white text-gray-600 border-gray-200 hover:border-primary/50 hover:bg-gray-50"
              }`}
              onClick={() => onChange({ tipoHorario: tipo })}
            >
              {tipo}
            </button>
          ))}
        </div>

        {formData.tipoHorario === "Rango de Horas" && (
          <div className={`mt-4 ${compactTimes ? "p-2 rounded-2xl" : "p-3 rounded-xl"} bg-secondary/10 border border-border/50 animate-in fade-in slide-in-from-top-2`}>
            <div className={`flex items-center gap-3 max-w-md ${compactTimes ? "px-2" : ""}`}>
              <div className={`flex items-center gap-2 flex-1 ${compactTimes ? "relative" : ""}`}>
                <label className={compactTimes
                  ? "text-[10px] font-bold text-muted-foreground whitespace-nowrap uppercase tracking-wider"
                  : "text-xs font-semibold text-muted-foreground whitespace-nowrap"}
                >
                  {compactTimes ? "De:" : "DE:"}
                </label>
                <Input
                  type="time"
                  className={compactTimes
                    ? "bg-white h-7 text-xs rounded-full border-gray-200 focus:border-primary px-3 shadow-sm w-24 text-center"
                    : "bg-white h-8 text-sm"}
                  value={start}
                  onChange={(e) => onChange({ rangoHoras: `${e.target.value} - ${end}` })}
                  required
                />
              </div>
              <div className={`text-muted-foreground ${compactTimes ? "text-xs" : "text-sm"}`}>-</div>
              <div className={`flex items-center gap-2 flex-1 ${compactTimes ? "relative" : ""}`}>
                <label className={compactTimes
                  ? "text-[10px] font-bold text-muted-foreground whitespace-nowrap uppercase tracking-wider"
                  : "text-xs font-semibold text-muted-foreground whitespace-nowrap"}
                >
                  {compactTimes ? "A:" : "A:"}
                </label>
                <Input
                  type="time"
                  className={compactTimes
                    ? "bg-white h-7 text-xs rounded-full border-gray-200 focus:border-primary px-3 shadow-sm w-24 text-center"
                    : "bg-white h-8 text-sm"}
                  value={end}
                  onChange={(e) => onChange({ rangoHoras: `${start} - ${e.target.value}` })}
                  required
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <label className="text-sm font-medium flex items-center gap-2">
          <Calendar className="h-4 w-4" /> Días Laborales
        </label>
        <div className="flex flex-wrap gap-2">
          {DAYS_OF_WEEK.map((day) => (
            <div
              key={day}
              className={`border rounded-full px-4 py-2 cursor-pointer text-sm transition-colors ${formData.diasLaborales.includes(day) ? "bg-primary text-primary-foreground border-primary" : "hover:bg-accent/5"} ${compactTimes ? (formData.diasLaborales.includes(day) ? "font-semibold" : "font-normal") : ""}`}
              onClick={() => toggleDay(day)}
            >
              {day}
            </div>
          ))}
        </div>
        {formData.diasLaborales.length === 0 && (
          <p className="text-xs text-red-500">Selecciona al menos un día.</p>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="sueldo" className="text-sm font-medium flex items-center gap-2">
          <DollarSign className="h-4 w-4" /> Sueldo (Opcional)
        </label>
        <Input
          id="sueldo"
          placeholder="Ej. $1,200 - $1,500 / sem o 'Pendiente'"
          value={formData.sueldo}
          onChange={(e) => onChange({ sueldo: e.target.value })}
        />
        <p className="text-xs text-muted-foreground">Si lo dejas vacío, aparecerá como &quot;Pendiente&quot;.</p>
      </div>
    </div>
  );
}
