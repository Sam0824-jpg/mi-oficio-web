"use client";

import { useState, useEffect, useCallback } from "react";
export type LocationScope = "localidad" | "estado" | "pais";

export interface FeedLocationState {
  localidad: string | null;
  estado: string | null;
  pais: string;
  scope: LocationScope;
  loading: boolean;
  error: string | null;
}

// Clave independiente de la búsqueda (user_location_v2)
const FEED_STORAGE_KEY = "feed_location_v1";
const SEARCH_STORAGE_KEY = "user_location_v2";

async function reverseGeocode(
  lat: number,
  lon: number
): Promise<{ localidad: string; estado: string; pais: string } | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=es`,
      { headers: { "User-Agent": "MiOficioWeb/1.0" } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data.address || {};

    const localidad = addr.municipality || addr.city || addr.town || addr.village || addr.suburb || addr.county || null;
    const estado = addr.state || addr.region || null;
    const pais = addr.country || "México";

    return localidad ? { localidad, estado: estado || "", pais } : null;
  } catch {
    return null;
  }
}

export function useFeedLocation() {
  const [state, setState] = useState<FeedLocationState>({
    localidad: null,
    estado: null,
    pais: "México",
    scope: "localidad",
    loading: false,
    error: null,
  });

  // Inicializar: leer feed_location_v1, o como fallback usar user_location_v2 (búsqueda)
  useEffect(() => {
    try {
      const feedSaved = localStorage.getItem(FEED_STORAGE_KEY);
      if (feedSaved) {
        const parsed = JSON.parse(feedSaved);
        if (parsed.localidad) {
          setState(prev => ({ ...prev, ...parsed, loading: false }));
          return;
        }
      }
      // Fallback: usar la misma ubicación detectada que la búsqueda
      const searchSaved = localStorage.getItem(SEARCH_STORAGE_KEY);
      if (searchSaved) {
        const parsed = JSON.parse(searchSaved);
        if (parsed.localidad) {
          const feedState = { ...parsed };
          try { localStorage.setItem(FEED_STORAGE_KEY, JSON.stringify(feedState)); } catch {}
          setState(prev => ({ ...prev, ...feedState, loading: false }));
          return;
        }
      }
    } catch {}
    // Sin ubicación guardada — auto-detectar; default a localidad
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      setState(prev => ({ ...prev, loading: true }));
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const result = await reverseGeocode(
            position.coords.latitude,
            position.coords.longitude
          );
          if (result) {
            const feedState = {
              localidad: result.localidad,
              estado: result.estado,
              pais: result.pais,
              scope: 'localidad' as LocationScope,
            };
            try { localStorage.setItem(FEED_STORAGE_KEY, JSON.stringify(feedState)); } catch {}
            setState(prev => ({ ...prev, ...feedState, loading: false }));
          } else {
            setState(prev => ({ ...prev, scope: 'localidad', loading: false }));
          }
        },
        () => {
          setState(prev => ({ ...prev, scope: 'localidad', loading: false }));
        },
        { timeout: 8000, maximumAge: 300000 }
      );
    } else {
      setState(prev => ({ ...prev, scope: 'localidad', loading: false }));
    }
  }, []);

  const persist = useCallback((updates: Partial<FeedLocationState>) => {
    setState(prev => {
      const next = { ...prev, ...updates };
      try {
        localStorage.setItem(FEED_STORAGE_KEY, JSON.stringify({
          localidad: next.localidad,
          estado: next.estado,
          pais: next.pais,
          scope: next.scope,
        }));
      } catch {}
      return next;
    });
  }, []);

  const setScope = useCallback((scope: LocationScope) => {
    persist({ scope });
  }, [persist]);

  const setManual = useCallback((localidad: string, estado: string) => {
    persist({ localidad, estado, loading: false, error: null });
  }, [persist]);

  const detectFromGPS = useCallback(async () => {
    if (!navigator.geolocation) {
      persist({ error: "Tu navegador no soporta geolocalización." });
      return;
    }

    persist({ loading: true, error: null });

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const coords = { lat: position.coords.latitude, lon: position.coords.longitude };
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
          persist({ loading: false, error: "No se pudo determinar tu localidad." });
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

  return { ...state, setScope, setManual, persist, detectFromGPS };
}
