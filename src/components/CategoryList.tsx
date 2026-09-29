"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRecentCategories } from "@/hooks/useRecentCategories";
import { useCategoryListSearch } from "@/hooks/useCategoryListSearch";
import { NotifyModal } from "@/components/NotifyModal";
import { LocationFilterPanel } from "@/components/LocationFilterPanel";
import { SearchResultFilters } from "@/components/search/SearchResultFilters";
import { CategorySearchBar } from "@/components/search/CategorySearchBar";
import { CategoryRecents } from "@/components/search/CategoryRecents";
import { CategoryResultsError } from "@/components/search/CategoryResultsChrome";
import { CategorySearchResults, type Category } from "@/components/CategorySearchResults";
import { loginWithCallback } from "@/lib/safe-callback-url";

interface CategoryListProps {
  groupedCategories: Record<string, Category[]>;
  groupOrder: string[];
}

export function CategoryList({ groupedCategories, groupOrder }: CategoryListProps) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    [groupOrder[0]]: true
  });
  const { recentCategories, saveRecent } = useRecentCategories();
  const [showNotifyModal, setShowNotifyModal] = useState(false);
  const [showLocalidadPanel, setShowLocalidadPanel] = useState(false);
  const { status } = useSession();

  const {
    searchTerm,
    setSearchTerm,
    matchingOficios,
    error,
    reload,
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
  } = useCategoryListSearch(groupedCategories, groupOrder);

  const toggleGroup = (groupName: string) => {
    setOpenGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <CategorySearchBar
        searchTerm={searchTerm}
        onSearchTermChange={setSearchTerm}
        onNotify={() => {
          if (status === "loading") return;
          if (status === "unauthenticated") {
            window.location.href = loginWithCallback();
            return;
          }
          setShowNotifyModal(true);
        }}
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
            {error ? (
              <CategoryResultsError message={error} onRetry={() => void reload()} />
            ) : (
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
            )}
        </div>

        {filteredGroups.length === 0 && !searchTerm && (
            <div className="text-center py-12 text-muted-foreground">
                No hay categorías disponibles.
            </div>
        )}

      </div>

      <NotifyModal
        open={showNotifyModal}
        onClose={() => setShowNotifyModal(false)}
        allCategories={Object.values(groupedCategories).flat()}
      />
    </div>
  );
}
