"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useUserLocation, type LocationScope } from "@/hooks/useUserLocation";
import { useBrowserCoords } from "@/hooks/useBrowserCoords";
import { buildOficioSearchUrl, buildSearchLocationQuery } from "@/lib/search-url";

export interface OficioCategoryResult {
  id: number;
  ownerId: number;
  titulo: string;
  descripcion: string;
  avgRating: number;
  reviewsCount?: number;
  distance: number | null;
  localidad: string | null;
  estado: string | null;
  pais: string | null;
  /** null cuando el perfil no tiene ningún producto con precio. */
  minPrice: number | null;
  isOpen: boolean;
  latitud: number | null;
  longitud: number | null;
  canReceiveRequest?: boolean;
  canReceiveReviews?: boolean;
  verified: boolean;
}

export function useCategoryResults(categorySlug: string) {
  const searchParams = useSearchParams();
  const [results, setResults] = useState<OficioCategoryResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState("none");
  const [isOpen, setIsOpen] = useState(false);
  const [isNear, setIsNear] = useState(false);
  const userLocation = useBrowserCoords();
  const userLoc = useUserLocation();
  const [selectedLocalidades, setSelectedLocalidades] = useState<string[]>([]);

  useEffect(() => {
    const scopeParam = searchParams.get("scope") as LocationScope | null;
    const localidadParam = searchParams.get("localidad");
    const estadoParam = searchParams.get("estado");
    if (scopeParam) userLoc.setScope(scopeParam);
    if (localidadParam && estadoParam) userLoc.setManual(localidadParam, estadoParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleLocalidad = (loc: string) => {
    setSelectedLocalidades((prev) =>
      prev.includes(loc) ? prev.filter((l) => l !== loc) : [...prev, loc]
    );
  };

  const fetchResults = useCallback(async () => {
    setLoading(true);
    setError(null);
    const url = buildOficioSearchUrl({
      category: categorySlug,
      locationQuery: buildSearchLocationQuery({
        scope: userLoc.scope,
        estado: userLoc.estado,
        localidad: userLoc.localidad,
        selectedLocalidades,
      }),
      isNear,
      sort,
      isOpen,
      userLocation,
    });

    try {
      const res = await fetch(url);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(typeof data.error === "string" ? data.error : "No se pudo cargar la búsqueda.");
        setResults([]);
        return;
      }
      const data = await res.json();
      setError(null);
      setResults(Array.isArray(data) ? data : data.results || []);
    } catch (e) {
      console.error("Fallo de red:", e);
      setError("No se pudo cargar la búsqueda.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [
    categorySlug,
    sort,
    isOpen,
    isNear,
    userLocation,
    userLoc.scope,
    userLoc.localidad,
    userLoc.estado,
    selectedLocalidades,
  ]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  return {
    results,
    loading,
    error,
    sort,
    setSort,
    isOpen,
    setIsOpen,
    isNear,
    setIsNear,
    userLocation,
    userLoc,
    selectedLocalidades,
    toggleLocalidad,
    fetchResults,
  };
}
