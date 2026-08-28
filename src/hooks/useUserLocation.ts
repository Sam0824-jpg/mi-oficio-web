"use client";

import {
  usePersistedLocation,
  type LocationScope,
  type LocationState,
} from "./usePersistedLocation";

export type { LocationScope };
export type UserLocationState = LocationState;

export function useUserLocation() {
  const loc = usePersistedLocation({
    storageKey: "user_location_v2",
  });
  return {
    localidad: loc.localidad,
    estado: loc.estado,
    pais: loc.pais,
    scope: loc.scope,
    loading: loc.loading,
    error: loc.error,
    detectFromGPS: loc.detectFromGPS,
    setManual: loc.setManual,
    setScope: loc.setScope,
  };
}
