"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { ApplicationSectionProps } from "./types";

export function PersonalSection({ formData, errors, isRequired, onChange }: ApplicationSectionProps) {
  return (
    <AccordionItem value="personal">
      <AccordionTrigger>1. Datos Personales</AccordionTrigger>
      <AccordionContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-1">
          <div className="space-y-2">
            <Label htmlFor="personal-apellidoPaterno">Apellido Paterno {isRequired("personal", "apellidoPaterno") && <span className="text-red-500">*</span>}</Label>
            <Input id="personal-apellidoPaterno" value={formData.personal.apellidoPaterno} onChange={(e) => onChange("personal", "apellidoPaterno", e.target.value)} className={errors["personal.apellidoPaterno"] ? "border-red-500" : ""} />
            {errors["personal.apellidoPaterno"] && <span className="text-xs text-red-500">{errors["personal.apellidoPaterno"]}</span>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="personal-apellidoMaterno">Apellido Materno {isRequired("personal", "apellidoMaterno") && <span className="text-red-500">*</span>}</Label>
            <Input id="personal-apellidoMaterno" value={formData.personal.apellidoMaterno} onChange={(e) => onChange("personal", "apellidoMaterno", e.target.value)} className={errors["personal.apellidoMaterno"] ? "border-red-500" : ""} />
            {errors["personal.apellidoMaterno"] && <span className="text-xs text-red-500">{errors["personal.apellidoMaterno"]}</span>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="personal-nombre">Nombre(s) {isRequired("personal", "nombre") && <span className="text-red-500">*</span>}</Label>
            <Input id="personal-nombre" value={formData.personal.nombre} onChange={(e) => onChange("personal", "nombre", e.target.value)} className={errors["personal.nombre"] ? "border-red-500" : ""} />
            {errors["personal.nombre"] && <span className="text-xs text-red-500">{errors["personal.nombre"]}</span>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="personal-fechaNacimiento">Fecha de Nacimiento {isRequired("personal", "fechaNacimiento") && <span className="text-red-500">*</span>}</Label>
            <Input id="personal-fechaNacimiento" type="date" value={formData.personal.fechaNacimiento} onChange={(e) => onChange("personal", "fechaNacimiento", e.target.value)} className={errors["personal.fechaNacimiento"] ? "border-red-500" : ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="personal-edad">Edad {isRequired("personal", "edad") && <span className="text-red-500">*</span>}</Label>
            <Input id="personal-edad" type="number" className={`w-20 ${errors["personal.edad"] ? "border-red-500" : ""}`} value={formData.personal.edad} onChange={(e) => onChange("personal", "edad", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="personal-sexo">Sexo {isRequired("personal", "sexo") && <span className="text-red-500">*</span>}</Label>
            <Select onValueChange={(v: string) => onChange("personal", "sexo", v)} value={formData.personal.sexo}>
              <SelectTrigger id="personal-sexo" className={errors["personal.sexo"] ? "border-red-500" : ""}><SelectValue placeholder="Seleccione" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Masculino">Masculino</SelectItem>
                <SelectItem value="Femenino">Femenino</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="personal-domicilio">Domicilio (Calle y Número) {isRequired("personal", "domicilio") && <span className="text-red-500">*</span>}</Label>
            <Input id="personal-domicilio" value={formData.personal.domicilio} onChange={(e) => onChange("personal", "domicilio", e.target.value)} className={errors["personal.domicilio"] ? "border-red-500" : ""} />
            {errors["personal.domicilio"] && <span className="text-xs text-red-500">{errors["personal.domicilio"]}</span>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="personal-colonia">Colonia {isRequired("personal", "colonia") && <span className="text-red-500">*</span>}</Label>
            <Input id="personal-colonia" value={formData.personal.colonia} onChange={(e) => onChange("personal", "colonia", e.target.value)} className={errors["personal.colonia"] ? "border-red-500" : ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="personal-municipio">Municipio / Alcaldía {isRequired("personal", "municipio") && <span className="text-red-500">*</span>}</Label>
            <Input id="personal-municipio" value={formData.personal.municipio} onChange={(e) => onChange("personal", "municipio", e.target.value)} className={errors["personal.municipio"] ? "border-red-500" : ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="personal-cp">Código Postal {isRequired("personal", "cp") && <span className="text-red-500">*</span>}</Label>
            <Input id="personal-cp" value={formData.personal.cp} onChange={(e) => onChange("personal", "cp", e.target.value)} className={errors["personal.cp"] ? "border-red-500" : ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="personal-telefono">Teléfono {isRequired("personal", "telefono") && <span className="text-red-500">*</span>}</Label>
            <Input id="personal-telefono" value={formData.personal.telefono} onChange={(e) => onChange("personal", "telefono", e.target.value)} className={errors["personal.telefono"] ? "border-red-500" : ""} />
            {errors["personal.telefono"] && <span className="text-xs text-red-500">{errors["personal.telefono"]}</span>}
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="personal-email">Correo Electrónico {isRequired("personal", "email") && <span className="text-red-500">*</span>}</Label>
            <Input id="personal-email" value={formData.personal.email} onChange={(e) => onChange("personal", "email", e.target.value)} className={errors["personal.email"] ? "border-red-500" : ""} />
            {errors["personal.email"] && <span className="text-xs text-red-500">{errors["personal.email"]}</span>}
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
