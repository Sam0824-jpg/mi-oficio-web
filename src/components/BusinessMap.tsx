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
    logo?: string | null;
    avgRating: number;
    latitud: number | null;
    longitud: number | null;
    distance?: number | null;
  }[];
  userLocation?: { lat: number, lng: number } | null;
}

// Custom Marker Icon (Business) - Mercado Libre Style (Blue)
// Using transform positioning for better reliability with Tailwind
const customIcon = L.divIcon({
  className: 'custom-business-marker',
  html: `
    <div class="relative flex items-center justify-center transform -translate-x-1/2 -translate-y-full hover:scale-110 transition-transform cursor-pointer filter drop-shadow-md">
      <div class="relative z-10 p-1">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="#009EE3" stroke="white" stroke-width="1.5">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
          <circle cx="12" cy="9" r="2.5" fill="white" stroke="none"/>
        </svg>
      </div>
    </div>
  `,
  iconSize: [0, 0], // Let CSS handle size
  iconAnchor: [0, 0], // CSS transforms handle centering
  popupAnchor: [0, -40]
});

// Custom Marker Icon (User Location - Blue Dot)
const userIcon = L.divIcon({
    className: 'user-location-marker',
    html: `
      <div class="relative flex items-center justify-center w-6 h-6">
        <div class="absolute w-full h-full bg-[#009EE3]/30 rounded-full animate-ping"></div>
        <div class="relative w-4 h-4 bg-[#009EE3] border-2 border-white rounded-full shadow-md"></div>
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12]
});

// Component to handle map bounds updates
function MapEffect({ businesses, userLocation }: { businesses: BusinessMapProps['businesses'], userLocation: BusinessMapProps['userLocation'] }) {
  const map = useMap();

  useEffect(() => {
    const validBusinesses = businesses.filter(b => b.latitud && b.longitud);
    const points: [number, number][] = validBusinesses.map(b => [b.latitud!, b.longitud!]);

    if (userLocation) {
        points.push([userLocation.lat, userLocation.lng]);
    }

    if (points.length === 0) return;

    const bounds = L.latLngBounds(points);
    
    // Add padding to bounds
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
  }, [businesses, userLocation, map]);

  return null;
}

export function BusinessMap({ businesses, userLocation }: BusinessMapProps) {
    const validBusinesses = useMemo(() => 
        businesses.filter(b => b.latitud && b.longitud), 
    [businesses]);

    // Default center logic: User Location -> First Business -> Mexico City
    const center: [number, number] = userLocation 
        ? [userLocation.lat, userLocation.lng]
        : validBusinesses.length > 0 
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
                {/* Modern clean tile layer (CartoDB Voyager - More detailed and distinct) */}
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                />
                
                {/* User Location Marker */}
                {userLocation && (
                    <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
                         <Popup>Tu ubicación actual</Popup>
                    </Marker>
                )}
                
                {/* Business Markers */}
                {validBusinesses.map((biz) => {
                     // Create dynamic icon per business
                     const markerIcon = L.divIcon({
                        className: 'custom-business-marker',
                        html: `
                          <div class="relative group cursor-pointer" style="width: auto; min-width: max-content;">
                             <div class="flex flex-col items-center transform -translate-x-1/2 -translate-y-full hover:scale-110 transition-transform duration-300 ease-out origin-bottom">
                                
                                <div class="flex items-center gap-2.5 bg-white/95 backdrop-blur-sm rounded-full pl-1 pr-3.5 py-1.5 shadow-[0_4px_15px_-3px_rgba(0,0,0,0.2)] border border-white/40 ring-1 ring-black/5 whitespace-nowrap mb-1.5">
                                    <div class="h-7 w-7 rounded-full bg-gray-50 overflow-hidden flex-shrink-0 border border-gray-200 flex items-center justify-center shadow-inner relative">
                                        ${biz.logo 
                                            ? `<img src="${biz.logo}" class="h-full w-full object-cover" alt="" />`
                                            : `<div class="w-full h-full bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center"><span class="text-[9px] font-black text-blue-600 tracking-tighter">${biz.titulo.substring(0,2).toUpperCase()}</span></div>`
                                        }
                                    </div>
                                    <div class="flex flex-col">
                                        <span class="text-[11px] font-bold text-gray-800 leading-tight max-w-[140px] truncate">${biz.titulo}</span>
                                        <div class="flex items-center gap-0.5 mt-0.5">
                                             <span class="text-[9px] font-bold bg-amber-100 text-amber-700 px-1 py-[1px] rounded flex items-center gap-0.5 border border-amber-200/50">
                                                ★ ${biz.avgRating.toFixed(1)}
                                             </span>
                                        </div>
                                    </div>
                                </div>

                                <div class="relative drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="#009EE3" stroke="white" stroke-width="2">
                                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
                                        <circle cx="12" cy="9" r="2.5" fill="white" stroke="none"/>
                                    </svg>
                                </div>
                             </div>
                          </div>
                        `,
                        iconSize: [0, 0], // CSS handles sizing
                        iconAnchor: [0, 0], // CSS handles positioning
                        popupAnchor: [0, -55]
                     });

                    return (
                    <Marker 
                        key={biz.id} 
                        position={[biz.latitud!, biz.longitud!]} 
                        icon={markerIcon}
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
                );
                })}

                <MapEffect businesses={businesses} userLocation={userLocation} />
            </MapContainer>
        </div>
    );
}
