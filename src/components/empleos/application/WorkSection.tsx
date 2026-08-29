"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { ApplicationSectionProps } from "./types";

const EMPLEOS = [
  { key: "ultimoEmpleo", title: "Último Empleo Actual o Anterior" },
  { key: "penultimoEmpleo", title: "Empleo Anterior" },
] as const;

export function WorkSection({ formData, errors, onDeepChange, config }: ApplicationSectionProps) {
  return (
    <AccordionItem value="empleo">
      <AccordionTrigger>
        4. Experiencia Laboral {config?.empleo?.experiencia && <span className="text-red-500 ml-1">*</span>}
        {errors["empleo.general"] && <span className="text-xs text-red-500 ml-2 font-normal">({errors["empleo.general"]})</span>}
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-6 p-1">
          {EMPLEOS.map(({ key, title }) => (
            <div key={key} className="space-y-3 border-b pb-6 last:border-0">
              <h4 className="font-medium text-primary">{title}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Nombre de la Compañía</Label>
                  <Input
                    value={formData.empleo[key].compania}
                    onChange={(e) => onDeepChange("empleo", key, "compania", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Puesto Desempeñado</Label>
                  <Input
                    value={formData.empleo[key].puesto}
                    onChange={(e) => onDeepChange("empleo", key, "puesto", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Fechas</Label>
                  <Input
                    placeholder="Inicio - Fin"
                    value={formData.empleo[key].fechas}
                    onChange={(e) => onDeepChange("empleo", key, "fechas", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Sueldo Mensual</Label>
                  <Input
                    value={formData.empleo[key].sueldo}
                    onChange={(e) => onDeepChange("empleo", key, "sueldo", e.target.value)}
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <Label className="text-xs">Motivo de Separación</Label>
                  <Input
                    value={formData.empleo[key].motivo}
                    onChange={(e) => onDeepChange("empleo", key, "motivo", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Nombre de Jefe Directo</Label>
                  <Input
                    value={formData.empleo[key].jefe}
                    onChange={(e) => onDeepChange("empleo", key, "jefe", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Teléfono</Label>
                  <Input
                    value={formData.empleo[key].telefono}
                    onChange={(e) => onDeepChange("empleo", key, "telefono", e.target.value)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
