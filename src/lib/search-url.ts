import type { BrowserCoords } from "@/hooks/useBrowserCoords";

export function buildSearchLocationQuery({
  scope,
  estado,
  localidad,
  selectedLocalidades,
}: {
  scope: string;
  estado: string | null;
  localidad: string | null;
  selectedLocalidades: string[];
}): string {
  const params = new URLSearchParams();
  params.set("scope", scope);
  if (estado) params.set("estado", estado);
  if (localidad) {
    const all = [localidad, ...selectedLocalidades].filter(Boolean);
    params.set("localidades", all.join(","));
    params.set("localidad", localidad);
  }
  return params.toString();
}

export function buildOficioSearchUrl({
  query,
  category,
  locationQuery,
  isNear,
  sort,
  isOpen,
  userLocation,
}: {
  query?: string;
  category?: string;
  locationQuery: string;
  isNear: boolean;
  sort: string;
  isOpen: boolean;
  userLocation: BrowserCoords | null;
}): string {
  let url = category
    ? `/api/search?category=${category}`
    : `/api/search?query=${encodeURIComponent(query ?? "")}`;

  if (locationQuery) url += `&${locationQuery}`;
  if (isNear) {
    url += `&sort=distance`;
  } else if (sort !== "none") {
    url += `&sort=${sort}`;
  }
  if (isOpen) url += `&open=true`;
  if (userLocation) {
    url += `&userLat=${userLocation.lat}&userLon=${userLocation.lng}`;
  }
  return url;
}
