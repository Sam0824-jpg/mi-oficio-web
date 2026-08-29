"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { ApplicationSectionProps } from "./types";

export function HealthSection({ formData, onChange }: ApplicationSectionProps) {
  return (
    <AccordionItem value="otros">
      <AccordionTrigger>5. Salud y Habilidades</AccordionTrigger>
      <AccordionContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-1">
          <div className="space-y-2">
            <Label>Estado de Salud Actual</Label>
            <Select onValueChange={(v: string) => onChange("salud", "estadoSalud", v)} value={formData.salud.estadoSalud}>
              <SelectTrigger><SelectValue placeholder="Seleccione" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Bueno">Bueno</SelectItem>
                <SelectItem value="Regular">Regular</SelectItem>
                <SelectItem value="Malo">Malo</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>¿Padece alguna enfermedad crónica?</Label>
            <Input placeholder="Especifique" value={formData.salud.enfermedadCronica} onChange={(e) => onChange("salud", "enfermedadCronica", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Idiomas que domina</Label>
            <Input value={formData.conocimientos.idiomas} onChange={(e) => onChange("conocimientos", "idiomas", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Software / Paquetes que maneja</Label>
            <Input value={formData.conocimientos.software} onChange={(e) => onChange("conocimientos", "software", e.target.value)} />
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
