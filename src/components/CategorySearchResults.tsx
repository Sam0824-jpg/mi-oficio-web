"use client";

import { OficioSearchCard } from "@/components/OficioSearchCard";
import { CategoryProductCard } from "@/components/search/CategoryProductCard";
import { CategoryGroupList } from "@/components/search/CategoryGroupList";
import { CategorySearchTabs } from "@/components/search/CategorySearchTabs";
import { getCategorySearchMatches } from "@/lib/category-search-matches";
import type { LocationScope } from "@/hooks/useUserLocation";
import dynamic from "next/dynamic";

const BusinessMap = dynamic(() => import("@/components/BusinessMap").then((mod) => mod.BusinessMap), {
  ssr: false,
  loading: () => <div className="h-[600px] w-full bg-secondary/20 animate-pulse rounded-3xl" />,
});

export interface Category {
  slug: string;
  nombre: string;
  cantidad: number;
}

export interface OficioResult {
  id: number;
  ownerId: number;
  titulo: string;
  logo?: string | null;
  descripcion: string;
  avgRating: number;
  reviewsCount?: number;
  /** null cuando el perfil no tiene ningún producto con precio. */
  minPrice: number | null;
  latitud: number | null;
  longitud: number | null;
  distance?: number | null;
  category?: {
    slug: string;
    name: string;
  };
  catalog?: {
    id?: number;
    name: string;
    description: string;
    price: number;
    imageUrl?: string | null;
  }[];
  isOpen: boolean;
  localidad?: string | null;
  estado?: string | null;
  canReceiveRequest?: boolean;
  canReceiveReviews?: boolean;
  verified: boolean;
}

export type SearchTab = "categories" | "businesses" | "products";

export type CategoryGroup = {
  groupName: string;
  cats: Category[];
  hasMatch: boolean;
};

interface CategorySearchResultsProps {
  searchTerm: string;
  matchingOficios: OficioResult[];
  locationScope: LocationScope;
  locationEstado: string | null;
  locationLocalidad: string | null;
  selectedLocalidades: string[];
  sort: string;
  isNear: boolean;
  userLocation: { lat: number; lng: number } | null;
  activeTab: SearchTab;
  setActiveTab: (tab: SearchTab) => void;
  showMap: boolean;
  setShowMap: (show: boolean) => void;
  filteredGroups: CategoryGroup[];
  openGroups: Record<string, boolean>;
  toggleGroup: (groupName: string) => void;
  saveRecent: (cat: Category) => void;
  locationAwareCounts: Record<string, number>;
}

export function CategorySearchResults({
  searchTerm,
  matchingOficios,
  locationScope,
  locationEstado,
  locationLocalidad,
  selectedLocalidades,
  sort,
  isNear,
  userLocation,
  activeTab,
  setActiveTab,
  showMap,
  setShowMap,
  filteredGroups,
  openGroups,
  toggleGroup,
  saveRecent,
  locationAwareCounts,
}: CategorySearchResultsProps) {
  const { matchingBusinesses, matchingProducts, businessesForMap, showMapButton } = getCategorySearchMatches({
    matchingOficios,
    searchTerm,
    locationScope,
    locationEstado,
    locationLocalidad,
    selectedLocalidades,
    sort,
    isNear,
    userLocation,
    activeTab,
  });

  const categoryCount = filteredGroups.reduce((sum, g) => sum + g.cats.length, 0);

  return (
    <>
      <CategorySearchTabs
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setShowMap={setShowMap}
        showMap={showMap}
        showMapButton={showMapButton}
        productCount={matchingProducts.length}
        businessCount={matchingBusinesses.length}
        categoryCount={categoryCount}
      />

      <div className="animate-in fade-in duration-200">
        {showMap && showMapButton ? (
          <div className="animate-in fade-in zoom-in-95 duration-300 h-[50vh] min-h-[350px] max-h-[500px] w-full rounded-2xl overflow-hidden shadow-sm border border-border/40 relative">
            <div className="absolute inset-0">
              <BusinessMap businesses={businessesForMap} userLocation={userLocation} />
            </div>
          </div>
        ) : (
          <>
            {activeTab === "products" && matchingProducts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {matchingProducts.map((product, i) => (
                  <CategoryProductCard key={`${product.oficio.id}-${i}`} product={product} />
                ))}
              </div>
            )}

            {activeTab === "businesses" && matchingBusinesses.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {matchingBusinesses.map((oficio) => (
                  <OficioSearchCard
                    key={oficio.id}
                    oficio={oficio}
                    categorySlug={oficio.category?.slug || "todos"}
                  />
                ))}
              </div>
            )}

            {activeTab === "categories" && filteredGroups.length > 0 && (
              <CategoryGroupList
                groups={filteredGroups}
                openGroups={openGroups}
                toggleGroup={toggleGroup}
                saveRecent={saveRecent}
                searchTerm={searchTerm}
                locationScope={locationScope}
                locationAwareCounts={locationAwareCounts}
              />
            )}
          </>
        )}
      </div>
    </>
  );
}
