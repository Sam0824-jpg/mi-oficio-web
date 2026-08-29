"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertTriangle, Loader2 } from "lucide-react";

export function CustomCategoryModal({
  open,
  onClose,
  name,
  onNameChange,
  group,
  onGroupChange,
  availableGroups,
  onCreate,
  creating,
}: {
  open: boolean;
  onClose: () => void;
  name: string;
  onNameChange: (value: string) => void;
  group: string;
  onGroupChange: (value: string) => void;
  availableGroups: string[];
  onCreate: () => void;
  creating: boolean;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-background rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
        <h3 className="font-bold text-lg">Agregar Nuevo Servicio</h3>

        <div className="bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 p-3 rounded-lg flex gap-3 text-sm border border-yellow-500/20">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <p>
            <strong>Importante:</strong> Investiga bien antes de agregar una categoría. Si no es correcta o ya existe una similar, será eliminada o sustituida por la que corresponda.
          </p>
        </div>

        <p className="text-sm text-muted-foreground">
          ¿No encuentras tu oficio? Agrégalo y ayúdanos a crecer.
        </p>

        <div className="space-y-2">
          <label className="text-sm font-medium">Nombre del Servicio</label>
          <Input
            placeholder="Ej. Paseador de Perros"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Categoría Principal (Grupo)</label>
          <select
            className="w-full p-2 border rounded-md bg-background"
            value={group}
            onChange={(e) => onGroupChange(e.target.value)}
          >
            <option value="">Selecciona un grupo...</option>
            {availableGroups.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={onCreate} disabled={creating}>
            {creating ? <Loader2 className="animate-spin" /> : "Agregar"}
          </Button>
        </div>
      </div>
    </div>
  );
}
