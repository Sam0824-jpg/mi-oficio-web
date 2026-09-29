"use client";

import { useRef, useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import ImageUpload from "@/components/ImageUpload";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Plus, Tag, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import type { MenuItem } from "@/components/menu/types";

const MAX_DESCRIPTION = 200;

export function MenuItemsEditor({
  items,
  maxItems,
  onChange,
}: {
  items: MenuItem[];
  maxItems: number;
  onChange: (items: MenuItem[]) => void;
}) {
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);
  // Un id temporal negativo no puede chocar con un id real de la base, así que
  // el servidor sabe que esa fila es nueva y la crea en vez de actualizarla.
  const nextTempId = useRef(-1);

  const isLimitReached = items.length >= maxItems;

  const addItem = () => {
    if (isLimitReached) {
      toast.error(`Tu plan permite hasta ${maxItems} productos o servicios.`);
      return;
    }
    onChange([
      ...items,
      { id: nextTempId.current--, name: "", price: "", description: "", imageUrl: null },
    ]);
  };

  const patchItem = (id: number, patch: Partial<MenuItem>) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removeItem = (id: number) => {
    onChange(items.filter((item) => item.id !== id));
    setItemToDelete(null);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-2">
        <div>
          <Label className="text-sm font-medium">Precios / Menú</Label>
          <p className="text-xs text-muted-foreground mt-1">
            Lo que agregues aquí se muestra en tu perfil y es lo que usan la búsqueda por
            producto y el filtro de precio.
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full border px-2 py-0.5 text-xs",
            isLimitReached
              ? "border-red-100 bg-red-50 text-red-600"
              : "border-transparent bg-secondary text-secondary-foreground"
          )}
        >
          {maxItems >= 999 ? "Ilimitado" : `${items.length} / ${maxItems}`}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-muted/20 py-8 text-muted-foreground/70">
          <Tag className="h-8 w-8 opacity-20" />
          <p className="text-sm">Aún no has agregado productos ni servicios.</p>
          <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={addItem}>
            Agregar el primero
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-xl border bg-card p-3 shadow-sm">
              <div className="flex gap-3">
                <div className="w-20 shrink-0">
                  <ImageUpload
                    value={item.imageUrl || ""}
                    onChange={(url) => patchItem(item.id, { imageUrl: (url as string) || null })}
                    onRemove={() => patchItem(item.id, { imageUrl: null })}
                    className="h-20 w-20 rounded-xl"
                    buttonClassName="w-20 md:w-20 px-1 rounded-xl"
                    layout="vertical"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex gap-2">
                    <Input
                      value={item.name}
                      onChange={(e) => patchItem(item.id, { name: e.target.value })}
                      placeholder="Nombre (ej. Corte de pelo)"
                      maxLength={200}
                      className="flex-1"
                    />
                    <div className="relative w-28 shrink-0">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                        $
                      </span>
                      <Input
                        value={item.price}
                        onChange={(e) => patchItem(item.id, { price: e.target.value })}
                        placeholder="0"
                        inputMode="decimal"
                        className="pl-7"
                      />
                    </div>
                  </div>

                  <Textarea
                    value={item.description}
                    onChange={(e) =>
                      patchItem(item.id, { description: e.target.value.slice(0, MAX_DESCRIPTION) })
                    }
                    placeholder="Descripción corta (opcional)"
                    rows={2}
                    className="resize-none text-sm"
                  />

                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground">
                      {item.description.length}/{MAX_DESCRIPTION}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1 text-xs text-muted-foreground hover:text-red-600"
                      onClick={() => setItemToDelete(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Quitar
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            className="w-full gap-2 rounded-xl"
            onClick={addItem}
            disabled={isLimitReached}
          >
            <Plus className="h-4 w-4" />
            {isLimitReached ? `Límite de ${maxItems} alcanzado` : "Agregar producto o servicio"}
          </Button>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Si dejas el precio vacío, el producto se muestra sin precio y no entra en el filtro.
      </p>

      <ConfirmDialog
        open={itemToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setItemToDelete(null);
        }}
        title="¿Quitar este producto o servicio?"
        description="Se eliminará de tu sección de Precios / Menú al guardar los cambios."
        confirmLabel="Quitar"
        onConfirm={() => {
          if (itemToDelete !== null) removeItem(itemToDelete);
        }}
      />
    </div>
  );
}
