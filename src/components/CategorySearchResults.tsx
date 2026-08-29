"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, MapPin, Star, Map as MapIcon, List as ListIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CategoryIcon } from "@/components/CategoryIcon";
import { cn, normalizeText } from "@/lib/utils";
import { RequestServiceButton } from "@/components/RequestServiceButton";
import { VerifiedBadge } from "@/components/ui/verified-badge";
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
  const router = useRouter();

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
                  <div
                    key={`${product.oficio.id}-${i}`}
                    onClick={() => router.push(`/profile/${product.oficio.ownerId}`)}
                    className="group cursor-pointer"
                  >
                    <Card className="border-border/40 bg-card rounded-2xl overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 h-full">
                      <div className="p-4">
                        <div className="flex justify-between items-start gap-2 mb-1">
                          <h3 className="text-sm font-semibold tracking-tight group-hover:text-primary transition-colors truncate flex-1">{product.name}</h3>
                          {product.price > 0 && (
                            <span className="text-sm font-bold text-primary shrink-0">${product.price.toLocaleString()}</span>
                          )}
                        </div>
                        {product.description && (
                          <p className="text-[11px] text-muted-foreground line-clamp-2 mb-2">{product.description}</p>
                        )}
                        <div className="flex items-center gap-1.5 mt-2">
                          <span className="text-[10px] text-muted-foreground">por</span>
                          <span className="text-[10px] font-medium truncate">{product.oficio.titulo}</span>
                          {product.oficio.verified && <VerifiedBadge className="h-3 w-3 shrink-0" />}
                          <span className={`ml-auto text-[10px] font-medium ${
                            product.oficio.isOpen ? "text-green-600" : "text-red-500"
                          }`}>
                            {product.oficio.isOpen ? "● Abierto" : "● Cerrado"}
                          </span>
                        </div>
                      </div>
                    </Card>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "businesses" && matchingBusinesses.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {matchingBusinesses.map((oficio) => (
                  <div
                    key={oficio.id}
                    onClick={() => router.push(`/profile/${oficio.ownerId}`)}
                    className="group cursor-pointer"
                  >
                    <Card className="border-border/40 bg-card rounded-2xl overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-full">
                      <div className="p-4 flex-1">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-1.5 min-w-0 flex-1 pr-2">
                            <h3 className="text-base font-semibold tracking-tight group-hover:text-primary transition-colors truncate">{oficio.titulo}</h3>
                            {oficio.verified && <VerifiedBadge className="h-4 w-4 shrink-0" />}
                          </div>
                          <span className={`text-[10px] font-medium shrink-0 ${
                            oficio.isOpen ? "text-green-600" : "text-red-500"
                          }`}>
                            {oficio.isOpen ? "● Abierto" : "● Cerrado"}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs mt-auto flex-wrap">
                          {oficio.canReceiveReviews !== false && (
                            <span className="flex items-center gap-1 text-muted-foreground">
                              <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                              {oficio.avgRating.toFixed(1)} <span className="text-[10px]">({oficio.reviewsCount || 0})</span>
                            </span>
                          )}
                          {(oficio.localidad || oficio.estado) && (
                            <a
                              href={`/oficios/${oficio.category?.slug || "todos"}?scope=localidad&localidad=${encodeURIComponent(oficio.localidad || "")}&estado=${encodeURIComponent(oficio.estado || "")}`}
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1 text-muted-foreground hover:text-primary hover:underline transition-colors"
                            >
                              <MapPin className="h-3 w-3" />
                              {[oficio.localidad, oficio.estado].filter(Boolean).join(", ")}
                            </a>
                          )}
                        </div>
                      </div>
                      <div className="px-4 pb-4 pt-0" onClick={(e) => e.stopPropagation()}>
                        <RequestServiceButton
                          oficioId={oficio.id}
                          oficioName={oficio.titulo}
                          canReceiveRequest={oficio.canReceiveRequest}
                          ownerId={oficio.ownerId}
                          className="w-full rounded-full bg-background hover:bg-muted text-foreground font-medium text-sm h-9 shadow-sm border border-border/60 hover:border-border transition-colors"
                        />
                      </div>
                    </Card>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "categories" && filteredGroups.length > 0 && (
              <div className="space-y-4">
                {filteredGroups.map(({ groupName, cats }) => {
                  const isGroupOpen = openGroups[groupName];
                  return (
                    <div key={groupName} className="border border-border/40 rounded-3xl overflow-hidden bg-card/50 shadow-sm transition-all duration-200 hover:border-border/80">
                      <button
                        type="button"
                        onClick={() => toggleGroup(groupName)}
                        className={cn(
                          "w-full flex items-center justify-between p-4 md:p-5 text-left transition-colors hover:bg-accent/5"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "h-8 w-8 rounded-full flex items-center justify-center transition-colors shrink-0",
                            isGroupOpen ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                          )}>
                            {isGroupOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </div>
                          <h2 className="text-sm md:text-base font-bold tracking-tight uppercase">{groupName}</h2>
                        </div>
                        <span className="text-[10px] md:text-xs font-medium bg-secondary/80 text-secondary-foreground px-2.5 py-1 rounded-full ml-2 shrink-0">
                          {cats.length} servicios
                        </span>
                      </button>

                      {isGroupOpen && (
                        <div className="p-4 md:p-5 pt-0 animate-in slide-in-from-top-2 duration-200">
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mt-1">
                            {cats.map((cat) => (
                              <Link
                                key={cat.slug}
                                href={`/oficios/${cat.slug}`}
                                onClick={() => saveRecent(cat)}
                                className="group"
                              >
                                <Card className="h-full bg-background/50 border-border/40 hover:border-primary/50 hover:bg-accent/5 transition-all duration-200 flex items-center p-3 gap-3 rounded-xl hover:-translate-y-0.5 hover:shadow-sm">
                                  <div className="p-2 rounded-full bg-secondary/50 text-foreground group-hover:bg-primary/10 group-hover:text-primary transition-all duration-200 shrink-0">
                                    <CategoryIcon slug={cat.slug} className="h-4 w-4" />
                                  </div>
                                  <div className="overflow-hidden">
                                    <h3 className="font-semibold text-sm capitalize truncate group-hover:text-primary transition-colors">{cat.nombre}</h3>
                                    <p className="text-[10px] text-muted-foreground truncate">
                                      {(!searchTerm || searchTerm.trim().length === 0 || locationScope === "pais")
                                        ? cat.cantidad
                                        : (locationAwareCounts[cat.slug] || 0)} servicios
                                    </p>
                                  </div>
                                </Card>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
