"use client";

import Link from "next/link";
import { Tag, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MenuItemCard } from "@/components/menu/MenuItemCard";
import type { PublicMenuItem } from "@/components/menu/types";

export function OficioDashboardMenu({
  oficioId,
  catalog,
  showCatalog,
}: {
  oficioId: number;
  catalog?: PublicMenuItem[] | null;
  showCatalog: boolean;
}) {
  const items = catalog ?? [];

  return (
    <div className="pt-4 space-y-4 mt-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-base flex items-center gap-2">
          <Tag className="h-4 w-4 text-primary" /> Precios / Menú
        </h3>
        <Button asChild variant="outline" size="sm" className="gap-1 rounded-full">
          <Link href={`/profile/edit/${oficioId}`}>
            <Pencil className="h-3.5 w-3.5" /> Editar
          </Link>
        </Button>
      </div>

      {!showCatalog && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700 border border-amber-100">
          Esta sección está oculta en tu perfil público. Actívala en Editar perfil, en
          visibilidad.
        </p>
      )}

      {items.length > 0 ? (
        <div className="flex flex-col gap-2">
          {items.map((item) => (
            <MenuItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="text-center py-8 bg-muted/30 rounded-xl border border-dashed">
          <Tag className="h-6 w-6 mx-auto mb-2 text-muted-foreground opacity-50" />
          <p className="text-sm text-muted-foreground">
            Aún no tienes productos ni servicios con precio.
          </p>
        </div>
      )}
    </div>
  );
}
