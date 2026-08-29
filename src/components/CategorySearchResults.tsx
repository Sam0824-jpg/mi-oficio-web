"use client";

import { Map as MapIcon, List as ListIcon } from "lucide-react";
import { cn, normalizeText } from "@/lib/utils";
import { OficioSearchCard } from "@/components/OficioSearchCard";
import { CategoryProductCard } from "@/components/search/CategoryProductCard";
import { CategoryGroupList } from "@/components/search/CategoryGroupList";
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
  minPrice: number;
  latitud: number | null;
  longitud: number | null;
  distance?: number | null;
  category?: {
    slug: string;
    name: string;
  };
  catalog?: {
    name: string;
    description: string;
    price: number;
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
  const searchNorm = normalizeText(searchTerm);
  const searchKeywords = searchNorm.split(/\s+/).filter((w) => w.length > 0);

  const locationFilteredOficios = matchingOficios.filter((o) => {
    if (locationScope === "pais") return true;
    if (locationScope === "estado" && locationEstado) {
      const estNorm = normalizeText(locationEstado);
      const oEstNorm = normalizeText(o.estado || "");
      if (!oEstNorm) return false;
      return oEstNorm.includes(estNorm) || estNorm.includes(oEstNorm);
    }
    if (locationScope === "localidad") {
      const allLocs = [locationLocalidad, ...selectedLocalidades].filter(Boolean) as string[];
      if (allLocs.length === 0) return true;
      const oLocNorm = normalizeText(o.localidad || "");
      if (!oLocNorm) return false;
      return allLocs.some((loc) => {
        const locNorm = normalizeText(loc);
        return locNorm && (oLocNorm.includes(locNorm) || locNorm.includes(oLocNorm));
      });
    }
    return true;
  });

  let matchingBusinesses = locationFilteredOficios.filter((o) => {
    if (!searchTerm || searchTerm.length === 0) return false;
    const tituloNorm = normalizeText(o.titulo);
    return searchKeywords.some((kw) => tituloNorm.includes(kw));
  });

  if (sort === "rating") {
    matchingBusinesses = [...matchingBusinesses].sort((a, b) => b.avgRating - a.avgRating);
  } else if (sort === "price" || sort === "rating_price") {
    matchingBusinesses = [...matchingBusinesses].sort((a, b) => (a.minPrice || Infinity) - (b.minPrice || Infinity));
  } else if (isNear && userLocation) {
    matchingBusinesses = [...matchingBusinesses].sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
  }

  let matchingProducts = locationFilteredOficios.flatMap((o) =>
    (o.catalog || [])
      .filter((item) => {
        if (!searchTerm || searchTerm.length === 0) return false;
        const nameNorm = normalizeText(item.name);
        const descNorm = normalizeText(item.description || "");
        return searchKeywords.some((kw) => nameNorm.includes(kw) || descNorm.includes(kw));
      })
      .map((item) => ({ ...item, oficio: o }))
  );

  if (sort === "rating") {
    matchingProducts = [...matchingProducts].sort((a, b) => b.oficio.avgRating - a.oficio.avgRating);
  } else if (sort === "price" || sort === "rating_price") {
    matchingProducts = [...matchingProducts].sort((a, b) => (a.price || 0) - (b.price || 0));
  } else if (isNear && userLocation) {
    matchingProducts = [...matchingProducts].sort((a, b) => (a.oficio.distance ?? Infinity) - (b.oficio.distance ?? Infinity));
  }

  let businessesForMap: OficioResult[] = [];
  let showMapButton = false;

  if (activeTab === "products" && matchingProducts.length > 0) {
    businessesForMap = Array.from(new Map(matchingProducts.map((p) => [p.oficio.id, p.oficio])).values());
    showMapButton = true;
  } else if (activeTab === "businesses" && matchingBusinesses.length > 0) {
    businessesForMap = matchingBusinesses;
    showMapButton = true;
  }

  return (
    <>
      <div className="flex items-center gap-1 bg-muted/50 border border-border/30 rounded-full p-1 w-full">
        <button
          type="button"
          onClick={() => { setActiveTab("products"); setShowMap(false); }}
          className={cn(
            "flex-1 px-2 py-1.5 rounded-full text-xs font-medium transition-all duration-200 text-center",
            activeTab === "products"
              ? "bg-background text-foreground shadow-sm border border-border/40"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Productos
          <span className="ml-1 text-[10px] text-muted-foreground">{matchingProducts.length}</span>
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab("businesses"); setShowMap(false); }}
          className={cn(
            "flex-1 px-2 py-1.5 rounded-full text-xs font-medium transition-all duration-200 text-center",
            activeTab === "businesses"
              ? "bg-background text-foreground shadow-sm border border-border/40"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Negocios
          <span className="ml-1 text-[10px] text-muted-foreground">{matchingBusinesses.length}</span>
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab("categories"); setShowMap(false); }}
          className={cn(
            "flex-1 px-2 py-1.5 rounded-full text-xs font-medium transition-all duration-200 text-center",
            activeTab === "categories"
              ? "bg-background text-foreground shadow-sm border border-border/40"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Categorías
          <span className="ml-1 text-[10px] text-muted-foreground">
            {filteredGroups.reduce((sum, g) => sum + g.cats.length, 0)}
          </span>
        </button>
      </div>

      {showMapButton && (
        <button
          type="button"
          onClick={() => setShowMap(!showMap)}
          className={cn(
            "w-full py-1.5 rounded-full text-xs font-medium transition-all border flex items-center justify-center gap-1.5",
            showMap
              ? "bg-secondary text-secondary-foreground border-secondary shadow-sm"
              : "bg-foreground text-background hover:opacity-90 border-transparent shadow-sm"
          )}
        >
          {showMap ? <ListIcon className="h-3.5 w-3.5" /> : <MapIcon className="h-3.5 w-3.5" />}
          {showMap ? "Ver Lista" : "Ver Mapa"}
        </button>
      )}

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
