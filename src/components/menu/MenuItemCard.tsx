"use client";

import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SafeImage } from "@/components/SafeImage";
import { Tag } from "lucide-react";
import { formatCatalogPrice, hasCatalogPrice } from "@/lib/catalog-price";
import type { PublicMenuItem } from "./types";

/**
 * Fila de la sección Precios / Menú: miniatura, nombre, precio y descripción.
 * La imagen solo se amplía si existe, para no abrir un diálogo vacío.
 */
export function MenuItemCard({ item }: { item: PublicMenuItem }) {
  const priced = hasCatalogPrice(item.price);

  const thumbnail = (
    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border bg-muted">
      {item.imageUrl ? (
        <SafeImage
          src={item.imageUrl}
          alt={item.name}
          fill
          sizes="40px"
          className="object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <Tag className="h-4 w-4 text-muted-foreground/40" />
        </div>
      )}
    </div>
  );

  return (
    <div className="group flex items-center gap-3 rounded-xl border border-border/50 bg-card px-3 py-2 shadow-sm transition-all hover:shadow-md">
      {item.imageUrl ? (
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              className="relative cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              aria-label={`Ver imagen de ${item.name}`}
            >
              {thumbnail}
            </button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl overflow-hidden border-none bg-black/90 p-0">
            <DialogTitle className="sr-only">{item.name}</DialogTitle>
            <div className="relative h-[70vh] w-full">
              <SafeImage
                src={item.imageUrl}
                alt={item.name}
                fill
                sizes="90vw"
                className="object-contain"
              />
            </div>
          </DialogContent>
        </Dialog>
      ) : (
        thumbnail
      )}

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <div className="flex items-start justify-between gap-3">
          <h4 className="text-sm font-semibold leading-tight">{item.name}</h4>
          {priced ? (
            <span className="shrink-0 font-bold text-primary">
              {formatCatalogPrice(item.price as number)}
            </span>
          ) : (
            <span className="shrink-0 text-xs text-muted-foreground">Consultar</span>
          )}
        </div>
        {item.description ? (
          <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p>
        ) : null}
      </div>
    </div>
  );
}
