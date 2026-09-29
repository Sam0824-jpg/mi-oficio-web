"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useUserLocation } from "@/hooks/useUserLocation";
import { useBrowserCoords } from "@/hooks/useBrowserCoords";
import { buildOficioSearchUrl, buildSearchLocationQuery } from "@/lib/search-url";
import { buildLocationAwareCounts, filterCategoryGroups } from "@/lib/category-search-matches";
import type { Category, OficioResult, SearchTab } from "@/components/CategorySearchResults";

export function useCategoryListSearch(
  groupedCategories: Record<string, Category[]>,
  groupOrder: string[]
) {
  const searchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get("q") || "");
  const [matchingOficios, setMatchingOficios] = useState<OficioResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SearchTab>("products");
  const [sort, setSort] = useState("none");
  const [isOpenFilter, setIsOpenFilter] = useState(false);
  const [isNear, setIsNear] = useState(false);
  const [showMap, setShowMap] = useState(false);

  const userLoc = useUserLocation();
  const [selectedLocalidades, setSelectedLocalidades] = useState<string[]>([]);
  const userLocation = useBrowserCoords();

  const toggleLocalidad = (loc: string) => {
    setSelectedLocalidades((prev) =>
      prev.includes(loc) ? prev.filter((l) => l !== loc) : [...prev, loc]
    );
  };

  const fetchMatches = useCallback(async () => {
    try {
      const url = buildOficioSearchUrl({
        query: searchTerm,
        locationQuery: buildSearchLocationQuery({
          scope: userLoc.scope,
          estado: userLoc.estado,
          localidad: userLoc.localidad,
          selectedLocalidades,
        }),
        isNear,
        sort,
        isOpen: isOpenFilter,
        userLocation,
      });

      const res = await fetch(url);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setMatchingOficios([]);
        setError(typeof data.error === "string" ? data.error : "No se pudo cargar la búsqueda.");
        return;
      }
      const data = await res.json();
      setError(null);
      setMatchingOficios(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error("Error searching oficios:", err);
      setMatchingOficios([]);
      setError("No se pudo cargar la búsqueda.");
    }
  }, [
    searchTerm,
    sort,
    isOpenFilter,
    isNear,
    userLocation,
    userLoc.scope,
    userLoc.localidad,
    userLoc.estado,
    selectedLocalidades,
  ]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      void fetchMatches();
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [fetchMatches]);

  useEffect(() => {
    if (error) {
      setActiveTab("categories");
      return;
    }
    if (searchTerm.trim().length > 0 && matchingOficios.length > 0) {
      setActiveTab("businesses");
    } else {
      setActiveTab("categories");
    }
  }, [matchingOficios, searchTerm, error]);

  const locationAwareCounts = buildLocationAwareCounts(matchingOficios);
  const filteredGroups = filterCategoryGroups(groupOrder, groupedCategories, searchTerm);

  return {
    searchTerm,
    setSearchTerm,
    matchingOficios,
    error,
    reload: fetchMatches,
    activeTab,
    setActiveTab,
    sort,
    setSort,
    isOpenFilter,
    setIsOpenFilter,
    isNear,
    setIsNear,
    showMap,
    setShowMap,
    userLoc,
    selectedLocalidades,
    toggleLocalidad,
    userLocation,
    locationAwareCounts,
    filteredGroups,
  };
}
