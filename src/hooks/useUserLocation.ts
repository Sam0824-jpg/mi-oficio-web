"use client";

import { useState, useEffect, useCallback } from "react";

export type LocationScope = "localidad" | "estado" | "pais";

export interface UserLocationState {
  localidad: string | null;
  estado: string | null;
  pais: string;
  scope: LocationScope;
  loading: boolean;
  error: string | null;
}

const STORAGE_KEY = "user_location_v2";

async function reverseGeocode(
  lat: number,
  lon: number
): Promise<{ localidad: string; estado: string; pais: string } | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=es`,
      {
        headers: { "User-Agent": "MiOficioWeb/1.0" },
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data.address || {};

    // Extract locality (municipality, city, town, village, suburb)
    const localidad =
      addr.municipality ||
      addr.city ||
      addr.town ||
      addr.village ||
      addr.suburb ||
      addr.county ||
      null;

    const estado =
      addr.state || addr.region || null;

    const pais = addr.country || "México";

    return localidad ? { localidad, estado: estado || "", pais } : null;
  } catch {
    return null;
  }
}

export function useUserLocation() {
  const [state, setState] = useState<UserLocationState>({
    localidad: null,
    estado: null,
    pais: "México",
    scope: "localidad",
    loading: false,
    error: null,
  });

  // Load from localStorage on mount — auto-detect if nothing saved
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Only restore if we actually have a localidad stored
        if (parsed.localidad) {
          setState((prev) => ({ ...prev, ...parsed, loading: false }));
          return; // Don't auto-detect if we already have a location
        }
      }
    } catch {
      // ignore
    }
    // No saved location — auto-detect via GPS silently
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      setState(prev => ({ ...prev, loading: true }));
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const result = await reverseGeocode(
            position.coords.latitude,
            position.coords.longitude
          );
          if (result) {
            const next = {
              localidad: result.localidad,
              estado: result.estado,
              pais: result.pais,
              scope: 'localidad' as LocationScope,
            };
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            } catch { /* ignore */ }
            setState(prev => ({ ...prev, ...next, loading: false, error: null }));
          } else {
            setState(prev => ({ ...prev, loading: false }));
          }
        },
        () => {
          // Permission denied or error — just stop loading silently
          setState(prev => ({ ...prev, loading: false }));
        },
        { timeout: 8000, maximumAge: 300000 }
      );
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persist = useCallback((updates: Partial<UserLocationState>) => {
    setState((prev) => {
      const next = { ...prev, ...updates };
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            localidad: next.localidad,
            estado: next.estado,
            pais: next.pais,
            scope: next.scope,
          })
        );
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const detectFromGPS = useCallback(async () => {
    if (!navigator.geolocation) {
      persist({ error: "Tu navegador no soporta geolocalización." });
      return;
    }

    persist({ loading: true, error: null });

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const coords = {
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        };

        const result = await reverseGeocode(coords.lat, coords.lon);

        if (result) {
          persist({
            localidad: result.localidad,
            estado: result.estado,
            pais: result.pais,
            loading: false,
            error: null,
          });
        } else {
          persist({
            loading: false,
            error: "No se pudo determinar tu localidad.",
          });
        }
      },
      (err) => {
        let msg = "No se pudo obtener tu ubicación.";
        if (err.code === 1) msg = "Permiso de ubicación denegado.";
        persist({ loading: false, error: msg });
      },
      { timeout: 10000, maximumAge: 60000 }
    );
  }, [persist]);

  const setManual = useCallback(
    (localidad: string, estado: string) => {
      persist({ localidad, estado, loading: false, error: null });
    },
    [persist]
  );

  const setScope = useCallback(
    (scope: LocationScope) => {
      persist({ scope });
    },
    [persist]
  );

  return {
    ...state,
    detectFromGPS,
    setManual,
    setScope,
  };
}
