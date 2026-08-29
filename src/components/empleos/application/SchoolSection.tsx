"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { ApplicationSectionProps } from "./types";

const NIVELES = ["primaria", "secundaria", "preparatoria", "profesional"] as const;

export function SchoolSection({ formData, errors, onDeepChange, config }: ApplicationSectionProps) {
  return (
    <AccordionItem value="escolaridad">
      <AccordionTrigger>
        3. Escolaridad {config?.escolaridad?.ultimoGrado && <span className="text-red-500 ml-1">*</span>}
        {errors["escolaridad.general"] && <span className="text-xs text-red-500 ml-2 font-normal">({errors["escolaridad.general"]})</span>}
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-6 p-1">
          {NIVELES.map((nivel) => (
            <div key={nivel} className="space-y-2 border-b pb-4 last:border-0">
              <h4 className="font-medium capitalize text-primary">{nivel}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Nombre de la Escuela</Label>
                  <Input
                    value={formData.escolaridad[nivel].nombre}
                    onChange={(e) => onDeepChange("escolaridad", nivel, "nombre", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Dirección</Label>
                  <Input
                    value={formData.escolaridad[nivel].direccion}
                    onChange={(e) => onDeepChange("escolaridad", nivel, "direccion", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Fechas / Años</Label>
                  <Input
                    value={formData.escolaridad[nivel].fechas}
                    onChange={(e) => onDeepChange("escolaridad", nivel, "fechas", e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Título Recibido</Label>
                  <Input
                    value={formData.escolaridad[nivel].titulo}
                    onChange={(e) => onDeepChange("escolaridad", nivel, "titulo", e.target.value)}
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
