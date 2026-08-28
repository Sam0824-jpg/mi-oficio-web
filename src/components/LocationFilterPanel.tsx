"use client";

import { MapPin, ChevronUp, ChevronDown, Navigation, Check, Loader2 } from "lucide-react";
import { LocalidadMapPicker } from "@/components/LocalidadMapPicker";
import type { LocationScope, UserLocationState } from "@/hooks/useUserLocation";

export type LocationFilterLocation = UserLocationState & {
  setScope: (scope: LocationScope) => void;
  detectFromGPS: () => void;
};

export function formatSearchLocationLabel(
  loc: Pick<UserLocationState, "scope" | "localidad" | "estado" | "pais">
): string {
  if (loc.scope === "pais") return loc.pais || "Todo el País";
  if (loc.scope === "estado") return loc.estado || "Seleccionar Estado";
  if (loc.localidad) return [loc.localidad, loc.estado].filter(Boolean).join(", ");
  return "Seleccionar ubicación";
}

interface LocationFilterFieldsProps {
  location: LocationFilterLocation;
  selectedLocalidades: string[];
  onToggleLocalidad: (loc: string) => void;
  mapCenter?: [number, number];
  heading?: string | null;
  showCurrentLabel?: boolean;
  showError?: boolean;
}

export function LocationFilterFields({
  location,
  selectedLocalidades,
  onToggleLocalidad,
  mapCenter,
  heading = "Mostrar resultados de:",
  showCurrentLabel = false,
  showError = true,
}: LocationFilterFieldsProps) {
  return (
    <>
      <div>
        {heading && (
          <p className="text-xs text-muted-foreground mb-2 font-medium">{heading}</p>
        )}
        <div className="flex gap-2">
          {(["localidad", "estado", "pais"] as LocationScope[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => location.setScope(s)}
              className={`flex-1 py-1.5 rounded-full text-[11px] font-semibold border transition-all ${
                location.scope === s
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-background border-border/50 text-muted-foreground hover:border-primary/50"
              }`}
            >
              {s === "localidad" ? "Mi Localidad" : s === "estado" ? "Mi Estado" : "Todo el País"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 flex-wrap mb-3 mt-3">
        <button
          type="button"
          onClick={() => location.detectFromGPS()}
          disabled={location.loading}
          className="flex items-center gap-1.5 text-xs text-primary border border-primary/30 px-3 py-1.5 rounded-full hover:bg-primary/5 transition-all disabled:opacity-60"
        >
          {location.loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Navigation className="h-3 w-3" />}
          Usar mi ubicación actual
        </button>
      </div>

      {showCurrentLabel && (
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <MapPin className="h-3 w-3 text-primary" />
          <span>{formatSearchLocationLabel(location)}</span>
        </div>
      )}

      {location.scope === "localidad" && location.localidad && (
        <div className={showCurrentLabel ? "mt-2" : undefined}>
          <p className="text-xs text-muted-foreground mb-2 font-medium">Incluir localidades vecinas:</p>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {selectedLocalidades.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => onToggleLocalidad(loc)}
                className="flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/30 font-medium"
              >
                <Check className="h-2.5 w-2.5" /> {loc} ✕
              </button>
            ))}
          </div>
          <div className="mt-2">
            <LocalidadMapPicker
              onPick={(loc) => {
                if (!selectedLocalidades.includes(loc)) {
                  onToggleLocalidad(loc);
                }
              }}
              center={mapCenter}
            />
          </div>
        </div>
      )}

      {showError && location.error && <p className="text-xs text-red-500">{location.error}</p>}
    </>
  );
}

interface LocationFilterPanelProps {
  location: LocationFilterLocation;
  selectedLocalidades: string[];
  onToggleLocalidad: (loc: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: () => void;
  mapCenter?: [number, number];
}

export function LocationFilterPanel({
  location,
  selectedLocalidades,
  onToggleLocalidad,
  open,
  onOpenChange,
  onApply,
  mapCenter,
}: LocationFilterPanelProps) {
  return (
    <>
      <div className="flex justify-end mt-2 mb-2">
        <button
          type="button"
          onClick={() => onOpenChange(!open)}
          className="flex items-center gap-1 text-[11px] text-primary font-medium hover:underline transition-all"
        >
          <MapPin className="h-3 w-3" />
          <span>{formatSearchLocationLabel(location)}</span>
          {selectedLocalidades.length > 0 && (
            <span className="text-[9px] bg-primary/10 text-primary px-1 py-0.5 rounded-full">
              +{selectedLocalidades.length}
            </span>
          )}
          {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
      </div>

      {open && (
        <div className="mb-4 p-4 bg-card border border-border/50 rounded-2xl shadow-lg space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
          <LocationFilterFields
            location={location}
            selectedLocalidades={selectedLocalidades}
            onToggleLocalidad={onToggleLocalidad}
            mapCenter={mapCenter}
          />
          <button
            type="button"
            onClick={onApply}
            className="w-full py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all"
          >
            Aplicar
          </button>
        </div>
      )}
    </>
  );
}
