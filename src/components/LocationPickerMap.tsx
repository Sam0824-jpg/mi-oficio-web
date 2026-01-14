"use client";

import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix for default marker icon in Next.js
// See: https://github.com/PaulLeCam/react-leaflet/issues/453
// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface LocationPickerMapProps {
  initialLat?: number;
  initialLng?: number;
  onLocationSelect: (lat: number, lng: number) => void;
}

// Custom sophisticated marker icon
const customIcon = L.divIcon({
  className: 'custom-marker-icon', // We'll rely on the inner HTML for styling to avoid Leaflet's default box model issues
  html: `
    <div class="relative flex items-center justify-center transform -translate-x-1/2 -translate-y-full">
      <div class="relative z-10">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="currentColor" class="text-primary drop-shadow-xl" stroke="white" stroke-width="1.5">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
          <circle cx="12" cy="9" r="2.5" fill="white" stroke="none"/>
        </svg>
      </div>
      <div class="absolute -bottom-1 w-4 h-1.5 bg-black/30 blur-[2px] rounded-full"></div>
    </div>
  `,
  iconSize: [0, 0], // Reset size to let CSS handle it via overflow-visible
  iconAnchor: [0, 0], // Center anchored via the CSS transform above
});

function LocationMarker({ onSelect, position }: { onSelect: (lat: number, lng: number) => void, position: { lat: number, lng: number } | null }) {
  const map = useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });

  useEffect(() => {
    if (position) {
        map.flyTo(position, map.getZoom());
    }
  }, [position, map]);

  return position === null ? null : (
    <Marker position={position} icon={customIcon}></Marker>
  );
}

export default function LocationPickerMap({ initialLat, initialLng, onLocationSelect }: LocationPickerMapProps) {
  const [position, setPosition] = useState<{ lat: number, lng: number } | null>(
    initialLat && initialLng ? { lat: initialLat, lng: initialLng } : null
  );

  // Default center (Mexico City roughly) fallback
  const fallbackCenter = { lat: 19.4326, lng: -99.1332 }; 
  const [center, setCenter] = useState(position || fallbackCenter);

  // If no initial position, try to get current location on mount
  useEffect(() => {
    if (!initialLat && !initialLng && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const newCenter = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                setCenter(newCenter);
                // Optionally set position automatically? User requested "start search where user is"
                // Let's set the center so they see it, but maybe not mark it until they click? 
                // Or maybe mark it for convenience. Let's start with just centering.
                // Actually, centering is handled by MapContainer 'center' prop which is static after mount unless changed?
                // We need a component to flyTo the new center.
            }, 
            (err) => {
                console.warn("Geolocation error:", err);
            }
        );
    }
  }, [initialLat, initialLng]);

  // Component to handle map center updates
  function MapUpdater({ center }: { center: { lat: number; lng: number } }) {
      const map = useMapEvents({});
      
      useEffect(() => {
          map.flyTo(center, map.getZoom());
      }, [center, map]);
      
      return null;
  }

  const handleSelect = (lat: number, lng: number) => {
    setPosition({ lat, lng });
    onLocationSelect(lat, lng);
  };

  return (
    <div className="h-[450px] w-full rounded-2xl overflow-hidden border-2 border-primary/10 shadow-lg relative group">
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-background/90 backdrop-blur-sm px-4 py-2 rounded-full shadow-md text-xs font-medium text-foreground/80 border pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity">
        Haz clic para marcar la ubicación de tu negocio
      </div>
      <MapContainer center={center} zoom={13} scrollWheelZoom={true} style={{ height: "100%", width: "100%" }}>
        <MapUpdater center={center} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />
        <LocationMarker onSelect={handleSelect} position={position} />
      </MapContainer>
    </div>
  );
}
