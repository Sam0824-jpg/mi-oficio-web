"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Loader2 } from "lucide-react";

// Fix Leaflet icons in Next.js
if (typeof window !== "undefined") {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
    iconUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
    shadowUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  });
}

interface PickedLocation {
  lat: number;
  lng: number;
  localidad: string;
  estado: string;
}

interface LocalidadMapPickerProps {
  /** Called when user confirms a picked locality */
  onPick: (localidad: string, estado: string) => void;
  /** Initial center (user current location) */
  center?: [number, number];
}

async function reverseGeocode(
  lat: number,
  lon: number
): Promise<{ localidad: string; estado: string } | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=es`,
      { headers: { "User-Agent": "MiOficioWeb/1.0" } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data.address || {};
    const localidad =
      addr.municipality ||
      addr.city ||
      addr.town ||
      addr.village ||
      addr.suburb ||
      addr.county ||
      null;
    const estado = addr.state || addr.region || null;
    return localidad ? { localidad, estado: estado || "" } : null;
  } catch {
    return null;
  }
}

function ClickHandler({
  onPick,
  setLoading,
}: {
  onPick: (loc: PickedLocation) => void;
  setLoading: (v: boolean) => void;
}) {
  useMapEvents({
    async click(e) {
      setLoading(true);
      const result = await reverseGeocode(e.latlng.lat, e.latlng.lng);
      if (result) {
        onPick({
          lat: e.latlng.lat,
          lng: e.latlng.lng,
          localidad: result.localidad,
          estado: result.estado,
        });
      }
      setLoading(false);
    },
  });
  return null;
}

export function LocalidadMapPicker({
  onPick,
  center = [22.15, -100.97], // San Luis Potosí by default
}: LocalidadMapPickerProps) {
  const [picked, setPicked] = useState<PickedLocation | null>(null);
  const [loading, setLoading] = useState(false);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-border/50 shadow-sm">
      {/* Instructional overlay */}
      <div className="absolute top-2 left-1/2 -translate-x-1/2 z-[1000] pointer-events-none">
        <span className="bg-black/70 text-white text-[10px] px-3 py-1 rounded-full font-medium backdrop-blur-sm">
          Toca el mapa para seleccionar una localidad
        </span>
      </div>

      {/* Loading overlay */}
      {loading && (
        <div className="absolute inset-0 z-[999] bg-background/60 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      )}

      <MapContainer
        center={center}
        zoom={10}
        scrollWheelZoom={true}
        style={{ height: "220px", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        <ClickHandler onPick={setPicked} setLoading={setLoading} />
        {picked && <Marker position={[picked.lat, picked.lng]} />}
      </MapContainer>

      {/* Confirm bar */}
      {picked && !loading && (
        <div className="absolute bottom-0 left-0 right-0 z-[1000] bg-background/95 backdrop-blur border-t border-border/40 px-3 py-2 flex items-center justify-between gap-2">
          <span className="text-xs font-medium truncate flex-1">
            📍 {picked.localidad}, {picked.estado}
          </span>
          <div className="flex gap-1.5 shrink-0">
            <button
              onClick={() => setPicked(null)}
              className="text-[10px] text-muted-foreground px-2 py-1 rounded-lg border border-border/40 hover:bg-accent/10 transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={() => {
                onPick(picked.localidad, picked.estado);
                setPicked(null);
              }}
              className="text-[10px] bg-primary text-primary-foreground px-3 py-1 rounded-lg hover:bg-primary/90 transition-all font-semibold"
            >
              Agregar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
