"use client";

import { DollarSign, MapPin, Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function SearchResultFilters({
  isOpen,
  onToggleOpen,
  isNear,
  onToggleNear,
  sort,
  onToggleSort,
  className,
}: {
  isOpen: boolean;
  onToggleOpen: () => void;
  isNear: boolean;
  onToggleNear: () => void;
  sort: string;
  onToggleSort: (id: string) => void;
  className?: string;
}) {
  return (
    // Con cuatro filtros ya no cabe todo en una línea en móvil, así que se
    // acomodan en dos filas y vuelven a una sola desde sm.
    <div className={cn("flex flex-wrap gap-1.5 pb-2 w-full", className)}>
      <button
        type="button"
        onClick={onToggleOpen}
        className={cn(
          "flex-1 basis-[calc(50%-0.375rem)] sm:basis-0 justify-center px-1.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-medium transition-all border flex items-center gap-1 shrink-0",
          isOpen
            ? "bg-green-600 text-white border-green-600 shadow-sm"
            : "bg-background border-border/40 hover:bg-accent/5 text-muted-foreground"
        )}
      >
        Abierto Ahora
      </button>
      <button
        type="button"
        onClick={onToggleNear}
        className={cn(
          "flex-1 basis-[calc(50%-0.375rem)] sm:basis-0 justify-center px-1.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-medium transition-all border flex items-center gap-1 shrink-0",
          isNear
            ? "bg-primary text-primary-foreground border-primary shadow-sm"
            : "bg-background border-border/40 hover:bg-accent/5 text-muted-foreground"
        )}
      >
        <MapPin className="h-2.5 w-2.5" /> Más Cerca
      </button>
      <button
        type="button"
        onClick={() => onToggleSort("rating")}
        className={cn(
          "flex-1 basis-[calc(50%-0.375rem)] sm:basis-0 justify-center px-1.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-medium transition-all border flex items-center gap-1 shrink-0",
          sort === "rating"
            ? "bg-primary text-primary-foreground border-primary shadow-sm"
            : "bg-background border-border/40 hover:bg-accent/5 text-muted-foreground"
        )}
      >
        <Star className="h-2.5 w-2.5" /> Mejor Calificación
      </button>
      <button
        type="button"
        onClick={() => onToggleSort("price")}
        className={cn(
          "flex-1 basis-[calc(50%-0.375rem)] sm:basis-0 justify-center px-1.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-medium transition-all border flex items-center gap-1 shrink-0",
          sort === "price"
            ? "bg-primary text-primary-foreground border-primary shadow-sm"
            : "bg-background border-border/40 hover:bg-accent/5 text-muted-foreground"
        )}
      >
        <DollarSign className="h-2.5 w-2.5" /> Menor Precio
      </button>
    </div>
  );
}
