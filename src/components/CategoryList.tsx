"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useUserLocation } from "@/hooks/useUserLocation";
import { useBrowserCoords } from "@/hooks/useBrowserCoords";
import { useRecentCategories } from "@/hooks/useRecentCategories";
import { buildOficioSearchUrl, buildSearchLocationQuery } from "@/lib/search-url";
import { normalizeText } from "@/lib/utils";
import { NotifyModal } from "@/components/NotifyModal";
import { LocationFilterPanel } from "@/components/LocationFilterPanel";
import { SearchResultFilters } from "@/components/search/SearchResultFilters";
import { CategorySearchBar } from "@/components/search/CategorySearchBar";
import { CategoryRecents } from "@/components/search/CategoryRecents";
import {
  CategorySearchResults,
  type Category,
  type OficioResult,
  type SearchTab,
} from "@/components/CategorySearchResults";

interface CategoryListProps {
  groupedCategories: Record<string, Category[]>;
  groupOrder: string[];
}

export function CategoryList({ groupedCategories, groupOrder }: CategoryListProps) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || "";
  
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    [groupOrder[0]]: true
  });
  const { recentCategories, saveRecent } = useRecentCategories();

  
  // Business Search State
  const [matchingOficios, setMatchingOficios] = useState<OficioResult[]>([]);

  // Tab State for search results
  const [activeTab, setActiveTab] = useState<SearchTab>('products');

  // Filter State
  const [sort, setSort] = useState('none');
  const [isOpenFilter, setIsOpenFilter] = useState(false);
  const [isNear, setIsNear] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showNotifyModal, setShowNotifyModal] = useState(false);

  // Location state (NEW — locality based)
  const userLoc = useUserLocation();
  const [selectedLocalidades, setSelectedLocalidades] = useState<string[]>([]);
  const [showLocalidadPanel, setShowLocalidadPanel] = useState(false);

  const toggleLocalidad = (loc: string) => {
    setSelectedLocalidades(prev =>
      prev.includes(loc) ? prev.filter(l => l !== loc) : [...prev, loc]
    );
  };

  const userLocation = useBrowserCoords();

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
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
          if (res.ok) {
            const data = await res.json();
            setMatchingOficios(Array.isArray(data) ? data : (data.results || []));
          }
        } catch (error) {
          console.error("Error searching oficios:", error);
        }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, sort, isOpenFilter, isNear, userLocation, userLoc.scope, userLoc.localidad, userLoc.estado, selectedLocalidades]);

  // Reset activeTab when search results change: prefer businesses > products > categories
  useEffect(() => {
    if (searchTerm.trim().length > 0 && matchingOficios.length > 0) {
      // If user actually searched and there are results, prefer showing businesses tab
      setActiveTab('businesses');
    } else {
      setActiveTab('categories');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchingOficios, searchTerm]);

  const toggleGroup = (groupName: string) => {
    setOpenGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  // Build locationAwareCounts here so we can use it to filter filteredGroups
  // (We replicate the logic because matchingOficios is already location-filtered by the API,
  // but we also have client-side locationFilteredOficios generated below. To avoid circular dependencies,
  // we can just use matchingOficios which the API ALREADY filtered by location!)
  const locationAwareCounts: Record<string, number> = {};
  matchingOficios.forEach(o => {
      if (o.category?.slug) {
          locationAwareCounts[o.category.slug] = (locationAwareCounts[o.category.slug] || 0) + 1;
      }
  });

  // Filter logic for categories
  const filteredGroups = groupOrder.map(groupName => {
    const cats = groupedCategories[groupName] || [];
    
    // Filter categories:
    // If no search term, show ALL categories.
    // If there is a search term, filter by the name AND ensure they exist in the current location.
    const filteredCats = cats.filter(cat => {
      if (!searchTerm || searchTerm.trim().length === 0) return true;
      // Show all categories whose name matches the search — count will be 0 if none in this location
      return normalizeText(cat.nombre).includes(normalizeText(searchTerm));
    });
    
    return {
      groupName,
      cats: filteredCats,
      hasMatch: filteredCats.length > 0
    };
  }).filter(group => group.hasMatch && group.cats.length > 0);



  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <CategorySearchBar
        searchTerm={searchTerm}
        onSearchTermChange={setSearchTerm}
        onNotify={() => setShowNotifyModal(true)}
      />

      {!searchTerm && (
        <CategoryRecents categories={recentCategories} onSelect={saveRecent} />
      )}

      <SearchResultFilters
        isOpen={isOpenFilter}
        onToggleOpen={() => setIsOpenFilter(!isOpenFilter)}
        isNear={isNear}
        onToggleNear={() => setIsNear(!isNear)}
        sort={sort}
        onToggleSort={(id) => setSort((prev) => (prev === id ? "none" : id))}
      />

      <LocationFilterPanel
        location={userLoc}
        selectedLocalidades={selectedLocalidades}
        onToggleLocalidad={toggleLocalidad}
        open={showLocalidadPanel}
        onOpenChange={setShowLocalidadPanel}
        onApply={() => setShowLocalidadPanel(false)}
        mapCenter={userLocation ? [userLocation.lat, userLocation.lng] : undefined}
      />

      <div className="space-y-4">
        <div className="space-y-3">
            <CategorySearchResults
              searchTerm={searchTerm}
              matchingOficios={matchingOficios}
              locationScope={userLoc.scope}
              locationEstado={userLoc.estado}
              locationLocalidad={userLoc.localidad}
              selectedLocalidades={selectedLocalidades}
              sort={sort}
              isNear={isNear}
              userLocation={userLocation}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              showMap={showMap}
              setShowMap={setShowMap}
              filteredGroups={filteredGroups}
              openGroups={openGroups}
              toggleGroup={toggleGroup}
              saveRecent={saveRecent}
              locationAwareCounts={locationAwareCounts}
            />
        </div>

        {filteredGroups.length === 0 && !searchTerm && (
            <div className="text-center py-12 text-muted-foreground">
                No hay categorías disponibles.
            </div>
        )}

      </div>

      {/* Notify Modal */}
      <NotifyModal
        open={showNotifyModal}
        onClose={() => setShowNotifyModal(false)}
        allCategories={Object.values(groupedCategories).flat()}
      />
    </div>
  );
}
