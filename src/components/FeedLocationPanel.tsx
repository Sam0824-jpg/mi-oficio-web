"use client";

import { MapPin, ChevronUp, ChevronDown, Navigation, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LocationFilterLocation } from "@/components/LocationFilterPanel";
import type { LocationScope } from "@/hooks/useUserLocation";

function formatFeedLocationLabel(
  loc: Pick<LocationFilterLocation, "scope" | "localidad" | "estado" | "pais">
): string {
  if (loc.scope === "pais") return loc.pais || "Todo el País";
  if (loc.scope === "estado") return loc.estado || "Todo el Estado";
  if (loc.localidad) return [loc.localidad, loc.estado].filter(Boolean).join(", ");
  return "Selecc. ubicación";
}

interface FeedLocationPanelProps {
  location: LocationFilterLocation;
  selectedLocalidades: string[];
  onToggleLocalidad: (loc: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FeedLocationPanel({
  location,
  selectedLocalidades,
  onToggleLocalidad,
  open,
  onOpenChange,
}: FeedLocationPanelProps) {
  return (
    <div className="flex justify-end mb-4 relative">
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary font-medium transition-all"
      >
        <MapPin className="h-3 w-3" />
        <span>{formatFeedLocationLabel(location)}</span>
        {selectedLocalidades.length > 0 && (
          <span className="text-[9px] bg-primary/10 text-primary px-1 py-0.5 rounded-full">
            +{selectedLocalidades.length}
          </span>
        )}
        {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
      </button>

      {open && (
        <div className="absolute top-6 right-0 z-50 w-72 p-4 bg-card border border-border/50 rounded-2xl shadow-xl space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
          <p className="text-xs font-semibold text-foreground">Ver publicaciones de:</p>

          <div className="flex gap-1.5">
            {(["localidad", "estado", "pais"] as LocationScope[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => location.setScope(s)}
                className={cn(
                  "flex-1 py-1.5 rounded-full text-[10px] font-semibold border transition-all",
                  location.scope === s
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-background border-border/50 text-muted-foreground hover:border-primary/50"
                )}
              >
                {s === "localidad" ? "Mi Ciudad" : s === "estado" ? "Mi Estado" : "Todo el País"}
              </button>
            ))}
          </div>

          <div className="pt-1">
            <Button
              variant="outline"
              className="w-full text-xs h-9 flex items-center gap-2 rounded-xl"
              onClick={(e) => {
                e.preventDefault();
                location.detectFromGPS();
              }}
              disabled={location.loading}
            >
              {location.loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Navigation className="h-4 w-4" />
              )}
              Usar mi ubicación actual
            </Button>

            {location.localidad && !location.loading && (
              <div className="mt-2 text-[11px] text-muted-foreground text-center bg-secondary/30 rounded-lg py-1.5 px-2">
                <span className="font-medium text-foreground">Actual:</span>{" "}
                {[location.localidad, location.estado].filter(Boolean).join(", ")}
              </div>
            )}
            {location.error && (
              <div className="mt-2 text-[11px] text-destructive text-center">
                {location.error}
              </div>
            )}
          </div>

          {location.scope === "localidad" && selectedLocalidades.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {selectedLocalidades.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => onToggleLocalidad(loc)}
                  className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/30"
                >
                  <Check className="h-2.5 w-2.5" /> {loc} ✕
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="w-full py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all"
          >
            Aplicar
          </button>
        </div>
      )}
    </div>
  );
}
