"use client";

import { Button } from "@/components/ui/button";
import { ArrowLeft, List as ListIcon, Map as MapIcon } from "lucide-react";

export function CategoryResultsHeader({
  title,
  showMap,
  onBack,
  onToggleMap,
}: {
  title: string;
  showMap: boolean;
  onBack: () => void;
  onToggleMap: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 mb-3">
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={onBack}
          className="rounded-full border-border/60 hover:bg-accent/10 h-8 w-8 shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-xl font-bold capitalize tracking-tight">{title}</h1>
      </div>

      <div className="flex gap-2">
        <Button
          variant="default"
          onClick={onToggleMap}
          className={`rounded-full h-8 px-4 gap-1.5 text-xs transition-all flex-1 sm:flex-none ${
            showMap
              ? "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              : "bg-foreground text-background hover:bg-foreground/90"
          }`}
        >
          {showMap ? <ListIcon className="h-3.5 w-3.5" /> : <MapIcon className="h-3.5 w-3.5" />}
          {showMap ? "Ver Lista" : "Ver Mapa"}
        </Button>
      </div>
    </div>
  );
}

export function CategoryResultsLoading() {
  return (
    <div className="flex justify-center items-center py-32">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
    </div>
  );
}

export function CategoryResultsEmpty({
  hasLocalidad,
  onViewCountry,
  onClearFilters,
}: {
  hasLocalidad: boolean;
  onViewCountry: () => void;
  onClearFilters: () => void;
}) {
  return (
    <div className="text-center py-24 bg-secondary/10 rounded-3xl border border-border/40 border-dashed">
      <p className="text-xl text-muted-foreground mb-2">No se encontraron resultados.</p>
      <p className="text-sm text-muted-foreground mb-4">
        {hasLocalidad
          ? "Prueba ampliando el alcance o cambiando la localidad."
          : "Selecciona una ubicación para ver resultados cercanos."}
      </p>
      <div className="flex gap-2 justify-center">
        <Button
          variant="outline"
          onClick={onViewCountry}
          className="rounded-full text-xs"
        >
          Ver en todo el país
        </Button>
        <Button
          variant="outline"
          onClick={onClearFilters}
          className="rounded-full text-xs"
        >
          Limpiar filtros
        </Button>
      </div>
    </div>
  );
}

export function CategoryResultsError({ message, onRetry }: { message?: string; onRetry: () => void }) {
  return (
    <div className="text-center py-24 bg-secondary/10 rounded-3xl border border-border/40 border-dashed space-y-3">
      <p className="text-xl text-muted-foreground">{message || "No se pudo cargar la búsqueda."}</p>
      <Button variant="outline" onClick={onRetry} className="rounded-full text-xs">
        Reintentar
      </Button>
    </div>
  );
}
