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
    storageKey: "feed_location_v1",
    fallbackKey: "user_location_v2",
    copyFallback: true,
    onAutoDetectFail: "scope-localidad",
  });
}
