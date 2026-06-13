"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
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
  /** Optional explicit center — if not provided, GPS is auto-detected */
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

// Flies the map to a new center whenever coordinates change
function FlyToCenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, 12, { duration: 1.2 });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center[0], center[1]]);
  return null;
}

export function LocalidadMapPicker({
  onPick,
  center: centerProp,
}: LocalidadMapPickerProps) {
  const [picked, setPicked] = useState<PickedLocation | null>(null);
  const [loading, setLoading] = useState(false);
  // Default to SLP until GPS resolves
  const [center, setCenter] = useState<[number, number]>(centerProp ?? [22.15, -100.97]);
  const [gpsReady, setGpsReady] = useState(!!centerProp);

  // Auto-detect GPS on mount if no explicit center was provided
  useEffect(() => {
    if (centerProp) {
      setCenter(centerProp);
      setGpsReady(true);
      return;
    }
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCenter([pos.coords.latitude, pos.coords.longitude]);
          setGpsReady(true);
        },
        () => setGpsReady(true) // GPS denied — keep default
      );
    } else {
      setGpsReady(true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Respond to parent passing new explicit center
  useEffect(() => {
    if (centerProp) {
      setCenter(centerProp);
      setGpsReady(true);
    }
  }, [centerProp]);

  return (
    <div className="space-y-2">
      <p className="text-[11px] text-muted-foreground flex items-center gap-1">
        Toca el mapa para seleccionar una localidad
      </p>
      <div className="relative rounded-2xl overflow-hidden border border-border/50 shadow-sm">

      {/* Loading overlay */}
      {loading && (
        <div className="absolute inset-0 z-[999] bg-background/60 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      )}

      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom={true}
        style={{ height: "220px", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        {/* Fly to GPS location once detected */}
        {gpsReady && <FlyToCenter center={center} />}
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
    </div>
  );
}
