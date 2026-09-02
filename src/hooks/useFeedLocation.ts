"use client";

import {
  usePersistedLocation,
  type LocationScope,
  type LocationState,
} from "./usePersistedLocation";

export type { LocationScope };
export type FeedLocationState = LocationState;

export function useFeedLocation() {
  return usePersistedLocation({
    storageKey: "user_location_v2",
    onAutoDetectFail: "scope-localidad",
  });
}
