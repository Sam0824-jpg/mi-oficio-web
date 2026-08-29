"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type BusinessBasicFieldsValue = {
  titulo: string;
  telefono: string;
  descripcion: string;
};

export function BusinessBasicFields({
  titulo,
  telefono,
  descripcion,
  titlePlaceholder = "Ej. Plomería Express",
  onChange,
}: BusinessBasicFieldsValue & {
  titlePlaceholder?: string;
  onChange: (patch: Partial<BusinessBasicFieldsValue>) => void;
}) {
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label className="text-sm font-medium">Nombre del Negocio / Título</Label>
          <Input
            placeholder={titlePlaceholder}
            value={titulo}
            onChange={(e) => onChange({ titulo: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label className="text-sm font-medium">Teléfono de Contacto</Label>
          <Input
            placeholder="Ej. 55 1234 5678"
            value={telefono}
            onChange={(e) => onChange({ telefono: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium">Descripción</Label>
        <Input
          placeholder="Describe tus servicios..."
          value={descripcion}
          onChange={(e) => onChange({ descripcion: e.target.value })}
        />
      </div>
    </>
  );
}
