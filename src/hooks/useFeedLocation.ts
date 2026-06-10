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
    // Sin ubicación guardada — no auto-detectar; mostrar todo el país
    setState(prev => ({ ...prev, scope: 'pais', loading: false }));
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

  return { ...state, setScope, setManual, persist };
}
