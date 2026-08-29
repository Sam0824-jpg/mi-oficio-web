"use client";

import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export const VISIBILITY_OPTIONS = [
  { id: "showOwnerName", label: "Mostrar 'Gestionado por'", desc: "Muestra tu nombre personal en el perfil público." },
  { id: "showContact", label: "Mostrar Teléfono", desc: "Permitir que los clientes vean tu número de contacto." },
  { id: "showLocation", label: "Mostrar Ubicación", desc: "Mostrar tu dirección exacta en el mapa." },
  { id: "showSchedule", label: "Mostrar Horarios", desc: "Mostrar tus días y horas de atención." },
  { id: "showSocial", label: "Mostrar Redes Sociales", desc: "Enlaces a tu Facebook e Instagram." },
  { id: "showGallery", label: "Mostrar Galería", desc: "Tus fotos de trabajos realizados." },
  { id: "showCatalog", label: "Mostrar Servicios/Productos", desc: "Permitir que los clientes vean tu lista de servicios en tu perfil." },
  { id: "reviewsVisible", label: "Mostrar Reseñas", desc: "Si desactivas esto, nadie podrá ver tus calificaciones ni comentarios." },
] as const;

export type VisibilityKey = (typeof VISIBILITY_OPTIONS)[number]["id"];

export type VisibilityFlags = Record<VisibilityKey, boolean>;

export function VisibilitySettings({
  values,
  onChange,
}: {
  values: VisibilityFlags;
  onChange: (key: VisibilityKey, checked: boolean) => void;
}) {
  return (
    <div className="space-y-4 pt-2">
      <h4 className="font-medium text-sm">Configuración de Visibilidad</h4>
      <div className="flex flex-col gap-4">
        {VISIBILITY_OPTIONS.map((item) => (
          <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg bg-secondary/10">
            <div className="space-y-0.5">
              <Label htmlFor={item.id} className="text-base font-medium cursor-pointer">{item.label}</Label>
              <p className="text-sm text-muted-foreground">{item.desc}</p>
            </div>
            <Switch
              id={item.id}
              checked={values[item.id]}
              onCheckedChange={(checked) => onChange(item.id, checked)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
