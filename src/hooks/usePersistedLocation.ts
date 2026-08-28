"use client";

import { useState, useEffect, useCallback } from "react";
import { reverseGeocode } from "@/lib/geocode";

export type LocationScope = "localidad" | "estado" | "pais";

export interface LocationState {
  localidad: string | null;
  estado: string | null;
  pais: string;
  scope: LocationScope;
  loading: boolean;
  error: string | null;
}

const INITIAL: LocationState = {
  localidad: null,
  estado: null,
  pais: "México",
  scope: "localidad",
  loading: false,
  error: null,
};

function readStored(key: string): Partial<LocationState> | null {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    if (parsed.localidad) return parsed;
  } catch {
    // ignore
  }
  return null;
}

function writeStored(key: string, state: LocationState) {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        localidad: state.localidad,
        estado: state.estado,
        pais: state.pais,
        scope: state.scope,
      })
    );
  } catch {
    // ignore
  }
}

export function usePersistedLocation(options: {
  storageKey: string;
  fallbackKey?: string;
  copyFallback?: boolean;
  onAutoDetectFail?: "idle" | "scope-localidad";
}) {
  const { storageKey, fallbackKey, copyFallback, onAutoDetectFail = "idle" } = options;
  const [state, setState] = useState<LocationState>(INITIAL);

  useEffect(() => {
    const stored = readStored(storageKey);
    if (stored) {
      setState((prev) => ({ ...prev, ...stored, loading: false }));
      return;
    }

    if (fallbackKey) {
      const fallback = readStored(fallbackKey);
      if (fallback) {
        if (copyFallback) {
          try {
            localStorage.setItem(storageKey, JSON.stringify(fallback));
          } catch {
            // ignore
          }
        }
        setState((prev) => ({ ...prev, ...fallback, loading: false }));
        return;
      }
    }

    const fail = () => {
      setState((prev) =>
        onAutoDetectFail === "scope-localidad"
          ? { ...prev, scope: "localidad", loading: false }
          : { ...prev, loading: false }
      );
    };

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      setState((prev) => ({ ...prev, loading: true }));
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const result = await reverseGeocode(
            position.coords.latitude,
            position.coords.longitude
          );
          if (result?.localidad) {
            const next = {
              localidad: result.localidad,
              estado: result.estado,
              pais: result.pais,
              scope: "localidad" as LocationScope,
            };
            try {
              localStorage.setItem(storageKey, JSON.stringify(next));
            } catch {
              // ignore
            }
            setState((prev) => ({ ...prev, ...next, loading: false, error: null }));
          } else {
            fail();
          }
        },
        () => fail(),
        { timeout: 8000, maximumAge: 300000 }
      );
    } else if (onAutoDetectFail === "scope-localidad") {
      setState((prev) => ({ ...prev, scope: "localidad", loading: false }));
    }
  }, [storageKey, fallbackKey, copyFallback, onAutoDetectFail]);

  const persist = useCallback(
    (updates: Partial<LocationState>) => {
      setState((prev) => {
        const next = { ...prev, ...updates };
        writeStored(storageKey, next);
        return next;
      });
    },
    [storageKey]
  );

  const detectFromGPS = useCallback(async () => {
    if (!navigator.geolocation) {
      persist({ error: "Tu navegador no soporta geolocalización." });
      return;
    }

    persist({ loading: true, error: null });

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const result = await reverseGeocode(
          position.coords.latitude,
          position.coords.longitude
        );

        if (result?.localidad) {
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
    persist,
    detectFromGPS,
    setManual,
    setScope,
  };
}
