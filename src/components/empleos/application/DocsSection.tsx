"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { ApplicationSectionProps } from "./types";

export function DocsSection({ formData, errors, isRequired, onChange }: ApplicationSectionProps) {
  return (
    <AccordionItem value="documentacion">
      <AccordionTrigger>2. Documentación Oficial</AccordionTrigger>
      <AccordionContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-1">
          <div className="space-y-2">
            <Label>CURP {isRequired("documentacion", "curp") && <span className="text-red-500">*</span>}</Label>
            <Input value={formData.documentacion.curp} onChange={(e) => onChange("documentacion", "curp", e.target.value)} className={errors["documentacion.curp"] ? "border-red-500" : ""} />
            {errors["documentacion.curp"] && <span className="text-xs text-red-500">{errors["documentacion.curp"]}</span>}
          </div>
          <div className="space-y-2">
            <Label>RFC {isRequired("documentacion", "rfc") && <span className="text-red-500">*</span>}</Label>
            <Input value={formData.documentacion.rfc} onChange={(e) => onChange("documentacion", "rfc", e.target.value)} className={errors["documentacion.rfc"] ? "border-red-500" : ""} />
            {errors["documentacion.rfc"] && <span className="text-xs text-red-500">{errors["documentacion.rfc"]}</span>}
          </div>
          <div className="space-y-2">
            <Label>No. Seguridad Social (IMSS) {isRequired("documentacion", "nss") && <span className="text-red-500">*</span>}</Label>
            <Input value={formData.documentacion.nss} onChange={(e) => onChange("documentacion", "nss", e.target.value)} className={errors["documentacion.nss"] ? "border-red-500" : ""} />
            {errors["documentacion.nss"] && <span className="text-xs text-red-500">{errors["documentacion.nss"]}</span>}
          </div>
          <div className="space-y-2">
            <Label>AFORE</Label>
            <Input value={formData.documentacion.afore} onChange={(e) => onChange("documentacion", "afore", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>¿Tiene Licencia de Manejo? {isRequired("documentacion", "licencia") && <span className="text-red-500">*</span>}</Label>
            <Select onValueChange={(v: string) => onChange("documentacion", "licencia", v)} value={formData.documentacion.licencia}>
              <SelectTrigger className={errors["documentacion.licencia"] ? "border-red-500" : ""}><SelectValue placeholder="Seleccione" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="No">No</SelectItem>
                <SelectItem value="Si">Sí</SelectItem>
              </SelectContent>
            </Select>
            {errors["documentacion.licencia"] && <span className="text-xs text-red-500">{errors["documentacion.licencia"]}</span>}
          </div>
          <div className="space-y-2">
            <Label>Número / Tipo de Licencia</Label>
            <Input value={formData.documentacion.licenciaNo} onChange={(e) => onChange("documentacion", "licenciaNo", e.target.value)} disabled={formData.documentacion.licencia !== "Si"} />
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
