"use client";

import { Tag } from "lucide-react";
import { MenuItemCard } from "@/components/menu/MenuItemCard";
import type { OficioProfile } from "./types";

export function PublicProfileMenu({
  oficio,
  isOwnerView,
}: {
  oficio: OficioProfile;
  isOwnerView: boolean;
}) {
  // La API manda catalog en null cuando el dueño oculta la sección, así que
  // aquí solo queda distinguir "oculta" de "todavía vacía".
  const hidden = !oficio.showCatalog;
  const items = oficio.catalog ?? [];

  if (hidden && !isOwnerView) {
    return (
      <div className="rounded-3xl bg-muted/10 py-12 text-center">
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <span className="text-2xl">🔒</span>
        </div>
        <h3 className="text-lg font-semibold">Precios privados</h3>
        <p className="mt-2 text-muted-foreground">
          El profesional ha decidido no mostrar su lista de precios.
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed bg-muted/30 py-16 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <Tag className="h-8 w-8 text-muted-foreground opacity-50" />
        </div>
        <h3 className="text-lg font-medium">Sin precios publicados</h3>
        <p className="text-muted-foreground">
          {isOwnerView
            ? "Agrega tus productos o servicios con precio desde Editar perfil."
            : "Este profesional aún no ha publicado su lista de precios."}
        </p>
      </div>
    );
  }

  const hints = [
    items.some((item) => item.imageUrl) ? "Toca una imagen para verla en grande." : null,
    hidden && isOwnerView ? "Solo tú ves esta sección: está oculta al público." : null,
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="mb-2 flex items-center gap-2 text-lg font-semibold">
          <Tag className="h-5 w-5 text-primary" /> Precios / Menú
        </h3>
        {hints.length > 0 && (
          <p className="mb-4 text-sm text-muted-foreground">{hints.join(" ")}</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {items.map((item) => (
          <MenuItemCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
