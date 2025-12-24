"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import Link from "next/link";
import { Star, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

// Fix for Leaflet default icon issues in Next.js
// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface BusinessMapProps {
  businesses: {
    id: number;
    ownerId: number;
    titulo: string;
    avgRating: number;
    latitud: number | null;
    longitud: number | null;
    distance?: number | null;
  }[];
}

// Custom Marker Icon
const customIcon = L.divIcon({
  className: 'custom-business-marker',
  html: `
    <div class="relative flex items-center justify-center transform -translate-x-1/2 -translate-y-full hover:scale-110 transition-transform cursor-pointer">
      <div class="relative z-10">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="#0f172a" class="drop-shadow-xl" stroke="white" stroke-width="1.5">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
          <circle cx="12" cy="9" r="2.5" fill="white" stroke="none"/>
        </svg>
      </div>
    </div>
  `,
  iconSize: [0, 0],
  iconAnchor: [0, 0],
  popupAnchor: [0, -40]
});

// Component to handle map bounds updates
function MapEffect({ businesses }: { businesses: BusinessMapProps['businesses'] }) {
  const map = useMap();

  useEffect(() => {
    if (businesses.length === 0) return;

    const validBusinesses = businesses.filter(b => b.latitud && b.longitud);
    if (validBusinesses.length === 0) return;

    const bounds = L.latLngBounds(
        validBusinesses.map(b => [b.latitud!, b.longitud!])
    );
    
    // Add padding to bounds
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
  }, [businesses, map]);

  return null;
}

export function BusinessMap({ businesses }: BusinessMapProps) {
    const validBusinesses = useMemo(() => 
        businesses.filter(b => b.latitud && b.longitud), 
    [businesses]);

    // Default center (Mexico City) if no businesses
    const center: [number, number] = validBusinesses.length > 0 
        ? [validBusinesses[0].latitud!, validBusinesses[0].longitud!]
        : [19.4326, -99.1332];

    return (
        <div className="h-[600px] w-full rounded-3xl overflow-hidden border border-border/40 shadow-xl relative z-0">
            <MapContainer 
                center={center} 
                zoom={13} 
                scrollWheelZoom={true} 
                style={{ height: "100%", width: "100%" }}
            >
                {/* Modern clean tile layer (CartoDB Voyager) */}
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                />
                
                {validBusinesses.map((biz) => (
                    <Marker 
                        key={biz.id} 
                        position={[biz.latitud!, biz.longitud!]} 
                        icon={customIcon}
                    >
                        <Popup className="custom-popup">
                            <div className="p-1 min-w-[200px]">
                                <h3 className="font-bold text-base mb-1">{biz.titulo}</h3>
                                
                                <div className="flex items-center gap-2 mb-3 text-xs">
                                     <div className="flex items-center gap-1 text-amber-500 font-bold bg-amber-50 px-1.5 py-0.5 rounded">
                                        <Star className="h-3 w-3 fill-current" /> {biz.avgRating.toFixed(1)}
                                     </div>
                                     {biz.distance && (
                                        <span className="text-muted-foreground flex items-center gap-0.5">
                                            <MapPin className="h-3 w-3" /> {biz.distance} km
                                        </span>
                                     )}
                                </div>

                                <div className="flex gap-2">
                                    <Button size="sm" className="w-full text-xs h-8 rounded-full" asChild>
                                        <Link href={`/profile/${biz.ownerId}`}>Ver Perfil</Link>
                                    </Button>
                                </div>
                            </div>
                        </Popup>
                    </Marker>
                ))}

                <MapEffect businesses={businesses} />
            </MapContainer>
        </div>
    );
}
