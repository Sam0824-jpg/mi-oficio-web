"use client";

import { useEffect, useState } from "react";

export type BrowserCoords = { lat: number; lng: number };

export function useBrowserCoords() {
  const [coords, setCoords] = useState<BrowserCoords | null>(null);

  useEffect(() => {
    if (!("geolocation" in navigator)) return;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => console.error("Error getting location:", error)
    );
  }, []);

  return coords;
}
