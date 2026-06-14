"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronUp, Search, MapPin, Star, Briefcase, Map as MapIcon, List as ListIcon, Navigation, Check, Loader2, Edit, Send } from "lucide-react";
import { useUserLocation, LocationScope } from "@/hooks/useUserLocation";
import { Card } from "@/components/ui/card";
import { CategoryIcon } from "@/components/CategoryIcon";
import { cn, normalizeText } from "@/lib/utils";
import { RequestServiceButton } from "@/components/RequestServiceButton";
import dynamic from 'next/dynamic';
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { LocalidadMapPicker } from "@/components/LocalidadMapPicker";
import { NotifyModal } from "@/components/NotifyModal";

const BusinessMap = dynamic(() => import('@/components/BusinessMap').then(mod => mod.BusinessMap), {
  ssr: false,
  loading: () => <div className="h-[600px] w-full bg-secondary/20 animate-pulse rounded-3xl" />
});

interface Category {
  slug: string;
  nombre: string;
  cantidad: number;
}

interface OficioResult {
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

interface CategoryListProps {
  groupedCategories: Record<string, Category[]>;
  groupOrder: string[];
}

export function CategoryList({ groupedCategories, groupOrder }: CategoryListProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQuery = searchParams.get('q') || "";
  
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    [groupOrder[0]]: true
  });
  const [recentCategories, setRecentCategories] = useState<Category[]>([]);

  
  // Business Search State
  const [matchingOficios, setMatchingOficios] = useState<OficioResult[]>([]);
  const [isSearchingOficios, setIsSearchingOficios] = useState(false);

  // Tab State for search results
  const [activeTab, setActiveTab] = useState<'categories' | 'businesses' | 'products'>('products');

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
  const [manualLocalidad, setManualLocalidad] = useState('');
  const [manualEstado, setManualEstado] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);

  const toggleLocalidad = (loc: string) => {
    setSelectedLocalidades(prev =>
      prev.includes(loc) ? prev.filter(l => l !== loc) : [...prev, loc]
    );
  };

  const buildLocationParams = () => {
    const p = new URLSearchParams();
    p.set('scope', userLoc.scope);
    if (userLoc.estado) p.set('estado', userLoc.estado);
    if (userLoc.localidad) {
      const all = [userLoc.localidad, ...selectedLocalidades].filter(Boolean);
      p.set('localidades', all.join(','));
      p.set('localidad', userLoc.localidad);
    }
    return p.toString();
  };

  const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | null>(null);

  // Get User Location (for map and distance calculation)
  useEffect(() => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setUserLocation({
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                });
            },
            (error) => console.error("Error getting location:", error)
        );
    }
  }, []);


  // Search Effect
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      // Allow search if term is present OR if filters are active (e.g. Near Me)
      // But primary use case in this component is text search. 
      // User requested "filters for when I search". So typically requires a term?
      // Actually, standard behavior: if I click "Near Me" I might expect everything near me.
      // But without a category or query, "everything near me" is huge.
      // Let's keep the requirement: "searchTerm.length >= 1" OR maybe just apply filters if present?
      // For now, let's Stick to requiring a term to show distinct results, unless user explicitly wants to browse all.
      // However, "CategoryList" shows Categories by default. The "Search" reveals professionals.
      // So filtering makes sense primarily when searching.
      // We want to fetch based on location even if the search term is empty,
      // so the categories tab and map reflect the currently available businesses.
      setIsSearchingOficios(true);
      try {
        let url = `/api/search?query=${encodeURIComponent(searchTerm)}`;
          
          // Add location params
          const locationQs = buildLocationParams();
          if (locationQs) url += `&${locationQs}`;

          // "Más Cerca" overrides sort to distance
          if (isNear) {
              url += `&sort=distance`;
          } else if (sort !== 'none') {
              url += `&sort=${sort}`;
          }

          if (isOpenFilter) url += `&open=true`;

          // ALWAYS send user location if available so we get distance data
          if (userLocation) {
              url += `&userLat=${userLocation.lat}&userLon=${userLocation.lng}`;
          }

          const res = await fetch(url);
          if (res.ok) {
            const data = await res.json();
            setMatchingOficios(data);
          }
        } catch (error) {
          console.error("Error searching oficios:", error);
        } finally {
          setIsSearchingOficios(false);
        }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, sort, isOpenFilter, isNear, userLocation, userLoc.scope, userLoc.localidad, userLoc.estado, selectedLocalidades]);

  // Load recents from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("recent_categories");
    if (saved) {
      try {
        setRecentCategories(JSON.parse(saved));
      } catch (e) {
        console.error("Error parsing recent categories", e);
      }
    }
  }, []);

  const saveRecent = (cat: Category) => {
    // Store up to 5 recent items
    const newRecents = [cat, ...recentCategories.filter(c => c.slug !== cat.slug)].slice(0, 5);
    setRecentCategories(newRecents);
    localStorage.setItem("recent_categories", JSON.stringify(newRecents));
  };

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
      
      const matchesSearch = normalizeText(cat.nombre).includes(normalizeText(searchTerm));
      // If we have any location filter active (not 'pais'), only show categories that actually have businesses there
      const hasBusinessesInLocation = userLoc.scope === 'pais' || (locationAwareCounts[cat.slug] || 0) > 0;
      return matchesSearch && hasBusinessesInLocation;
    });
    
    return {
      groupName,
      cats: filteredCats,
      hasMatch: filteredCats.length > 0
    };
  }).filter(group => group.hasMatch && group.cats.length > 0);



  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      
      {/* Search Bar */}
      {/* Search Bar Unified with Home */}
      <div className="mb-8 max-w-3xl mx-auto w-full animate-in fade-in slide-in-from-top-4 duration-500">
        <div 
          style={{ viewTransitionName: 'search-bar' }}
          className="relative flex items-center w-full h-14 md:h-16 bg-background hover:bg-background/95 backdrop-blur-lg border border-border/80 shadow-lg rounded-full transition-all duration-300 focus-within:shadow-xl focus-within:border-primary/50 group"
        >
          <Search className="absolute left-5 md:left-6 h-5 w-5 md:h-6 md:w-6 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <input
            type="text"
            placeholder="¿Qué estás buscando? (Ej. plomero, limpieza, mecánico...)"
            className="w-full h-full pl-12 md:pl-16 pr-4 sm:pr-24 bg-transparent text-[16px] md:text-base text-foreground font-medium rounded-full focus:outline-none placeholder:text-muted-foreground/70"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            autoFocus
          />
          <div className="absolute right-2 hidden sm:flex items-center justify-center bg-primary text-primary-foreground rounded-full px-5 py-1.5 text-sm font-bold shadow-sm pointer-events-none">
             Buscar
          </div>
        </div>

        {/* Notificar Button — edge-to-edge, inverted colors */}
        <div className="mt-3 w-full">
          <button
            onClick={() => setShowNotifyModal(true)}
            className="w-full flex items-center justify-center gap-2 text-sm font-semibold bg-foreground text-background hover:bg-foreground/90 px-4 py-3 rounded-full transition-all shadow-md"
          >
            <Send className="h-4 w-4" /> Notificar
          </button>
        </div>
      </div>

      {/* Recents Section (Only show when not searching) */}
      {!searchTerm && recentCategories.length > 0 && (
        <div className="mb-12">
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                        <span className="text-blue-500">↺</span> Recientes
                    </h3>
                </div>
                <div className="flex overflow-x-auto scrollbar-hide gap-2 pb-2 w-full">
                    {recentCategories.map(cat => (
                        <Link 
                            key={cat.slug} 
                            href={`/oficios/${cat.slug}`}
                            onClick={() => saveRecent(cat)} // Update order on click
                            className="px-4 py-2 rounded-full bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors text-sm border border-border/50 whitespace-nowrap shrink-0"
                        >
                            {cat.nombre}
                        </Link>
                    ))}
                </div>
            </div>
        </div>
      )}

      {/* Filters Section — below Notificar, above location */}
      <div className="flex gap-1.5 pb-2 w-full">
          {/* Open Now Filter — first */}
          <button
              onClick={() => setIsOpenFilter(!isOpenFilter)}
              className={cn(
                  "flex-1 justify-center px-1.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-medium transition-all border flex items-center gap-1 shrink-0",
                  isOpenFilter 
                      ? "bg-green-600 text-white border-green-600 shadow-sm" 
                      : "bg-background border-border/40 hover:bg-accent/5 text-muted-foreground"
              )}
          >
              Abierto Ahora
          </button>

          {/* Distance Filter */}
          <button
              onClick={() => setIsNear(!isNear)}
              className={cn(
                  "flex-1 justify-center px-1.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-medium transition-all border flex items-center gap-1 shrink-0",
                  isNear 
                      ? "bg-primary text-primary-foreground border-primary shadow-sm" 
                      : "bg-background border-border/40 hover:bg-accent/5 text-muted-foreground"
              )}
          >
              <MapPin className="h-2.5 w-2.5" /> Más Cerca
          </button>

          {/* Sort Filters: Mejor Calificación */}
          {[
              { id: 'rating', label: 'Mejor Calificación', icon: Star },
          ].map((filter) => (
              <button
                  key={filter.id}
                  onClick={() => setSort(prev => prev === filter.id ? 'none' : filter.id)}
                  className={cn(
                      "flex-1 justify-center px-1.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-medium transition-all border flex items-center gap-1 shrink-0",
                      sort === filter.id 
                          ? "bg-primary text-primary-foreground border-primary shadow-sm" 
                          : "bg-background border-border/40 hover:bg-accent/5 text-muted-foreground"
                  )}
              >
                  {filter.icon && <filter.icon className="h-2.5 w-2.5" />}
                  {filter.label}
              </button>
          ))}
      </div>

      {/* Location Link — below filters, above tabs */}
      <div className="flex justify-end mt-2 mb-2">
        <button
          onClick={() => setShowLocalidadPanel(v => !v)}
          className="flex items-center gap-1 text-[11px] text-primary font-medium hover:underline transition-all"
        >
          <MapPin className="h-3 w-3" />
          <span>
            {userLoc.scope === 'pais'
              ? (userLoc.pais || 'Todo el País')
              : userLoc.scope === 'estado'
                ? (userLoc.estado || 'Seleccionar Estado')
                : userLoc.localidad
                  ? [userLoc.localidad, userLoc.estado].filter(Boolean).join(', ')
                  : 'Seleccionar ubicación'
            }
          </span>
          {selectedLocalidades.length > 0 && (
            <span className="text-[9px] bg-primary/10 text-primary px-1 py-0.5 rounded-full">
              +{selectedLocalidades.length}
            </span>
          )}
          {showLocalidadPanel ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
      </div>

      {/* Location Panel */}
      {showLocalidadPanel && (
        <div className="mb-4 p-4 bg-card border border-border/50 rounded-2xl shadow-lg space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
          {/* Scope Pills */}
          <div>
            <p className="text-xs text-muted-foreground mb-2 font-medium">Mostrar resultados de:</p>
            <div className="flex gap-2">
              {(['localidad', 'estado', 'pais'] as LocationScope[]).map(s => (
                <button
                  key={s}
                  onClick={() => userLoc.setScope(s)}
                  className={`flex-1 py-1.5 rounded-full text-[11px] font-semibold border transition-all ${
                    userLoc.scope === s
                      ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                      : 'bg-background border-border/50 text-muted-foreground hover:border-primary/50'
                  }`}
                >
                  {s === 'localidad' ? 'Mi Localidad' : s === 'estado' ? 'Mi Estado' : 'Todo el País'}
                </button>
              ))}
            </div>
          </div>

          {/* GPS */}
          <div className="flex gap-2 flex-wrap mb-3 mt-3">
            <button
              onClick={() => { userLoc.detectFromGPS(); setShowManualInput(false); }}
              disabled={userLoc.loading}
              className="flex items-center gap-1.5 text-xs text-primary border border-primary/30 px-3 py-1.5 rounded-full hover:bg-primary/5 transition-all disabled:opacity-60"
            >
              {userLoc.loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Navigation className="h-3 w-3" />}
              Usar mi ubicación actual
            </button>
          </div>

          {/* Localidades vecinas */}
          {userLoc.scope === 'localidad' && userLoc.localidad && (
            <div>
              <p className="text-xs text-muted-foreground mb-2 font-medium">Incluir localidades vecinas:</p>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {selectedLocalidades.map(loc => (
                  <button
                    key={loc}
                    onClick={() => toggleLocalidad(loc)}
                    className="flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/30 font-medium"
                  >
                    <Check className="h-2.5 w-2.5" /> {loc} ✕
                  </button>
                ))}
              </div>
              
              {/* Map Picker for neighbors */}
              <div className="mt-2">
                <LocalidadMapPicker 
                  onPick={(loc) => {
                    if (!selectedLocalidades.includes(loc)) {
                      toggleLocalidad(loc);
                    }
                  }}
                  center={userLocation ? [userLocation.lat, userLocation.lng] : undefined}
                />
              </div>
            </div>
          )}

          {userLoc.error && <p className="text-xs text-red-500">{userLoc.error}</p>}

          <button
            onClick={() => setShowLocalidadPanel(false)}
            className="w-full py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all"
          >
            Aplicar
          </button>
        </div>
      )}

      <div className="space-y-4">
        <div className="space-y-3">
            {/* Tab Switcher — 3 tabs ancho completo */}
            {(() => {
                // Normalize search for accent/case insensitive matching
                const searchNorm = normalizeText(searchTerm);
                const searchKeywords = searchNorm.split(/\s+/).filter(w => w.length > 0);

                // Client-side location filter: ensure businesses match the selected location
                // Businesses with no registered location are EXCLUDED when a location filter is active.
                const locationFilteredOficios = matchingOficios.filter(o => {
                    if (userLoc.scope === 'pais') return true; // No location restriction
                    if (userLoc.scope === 'estado' && userLoc.estado) {
                        const estNorm = normalizeText(userLoc.estado);
                        const oEstNorm = normalizeText(o.estado || '');
                        if (!oEstNorm) return false; // no location registered — exclude
                        return oEstNorm.includes(estNorm) || estNorm.includes(oEstNorm);
                    }
                    if (userLoc.scope === 'localidad') {
                        const allLocs = [userLoc.localidad, ...selectedLocalidades].filter(Boolean) as string[];
                        if (allLocs.length === 0) return true;
                        const oLocNorm = normalizeText(o.localidad || '');
                        if (!oLocNorm) return false; // no location registered — exclude
                        return allLocs.some(loc => {
                            const locNorm = normalizeText(loc);
                            return locNorm && (oLocNorm.includes(locNorm) || locNorm.includes(oLocNorm));
                        });
                    }
                    return true;
                });

                // Negocios tab: only businesses whose NAME matches the search query
                let matchingBusinesses = locationFilteredOficios.filter(o => {
                    if (!searchTerm || searchTerm.length === 0) return false;
                    const tituloNorm = normalizeText(o.titulo);
                    return searchKeywords.some(kw => tituloNorm.includes(kw));
                });

                // Apply sorting to businesses based on active filter
                if (sort === 'rating') {
                    matchingBusinesses = [...matchingBusinesses].sort((a, b) => b.avgRating - a.avgRating);
                } else if (sort === 'price' || sort === 'rating_price') {
                    matchingBusinesses = [...matchingBusinesses].sort((a, b) => (a.minPrice || Infinity) - (b.minPrice || Infinity));
                } else if (isNear && userLocation) {
                    matchingBusinesses = [...matchingBusinesses].sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
                }
                
                // Filter products: only show catalog items whose name or description
                // matches the search term (accent/case insensitive)
                // Use locationFilteredOficios to ensure products only come from businesses in the right location
                let matchingProducts = locationFilteredOficios.flatMap(o =>
                    (o.catalog || [])
                        .filter(item => {
                            if (!searchTerm || searchTerm.length === 0) return false;
                            const nameNorm = normalizeText(item.name);
                            const descNorm = normalizeText(item.description || '');
                            return searchKeywords.some(kw => nameNorm.includes(kw) || descNorm.includes(kw));
                        })
                        .map(item => ({ ...item, oficio: o }))
                );
                
                // Apply sorting to products based on active filter
                if (sort === 'rating') {
                    matchingProducts = [...matchingProducts].sort((a, b) => b.oficio.avgRating - a.oficio.avgRating);
                } else if (sort === 'price' || sort === 'rating_price') {
                    matchingProducts = [...matchingProducts].sort((a, b) => (a.price || 0) - (b.price || 0));
                } else if (isNear && userLocation) {
                    matchingProducts = [...matchingProducts].sort((a, b) => (a.oficio.distance ?? Infinity) - (b.oficio.distance ?? Infinity));
                }
                
                // locationAwareCounts is now calculated at the top level so filteredGroups can use it
                // We just keep the reference here for consistency in the UI if needed


                let businessesForMap: any[] = [];
                let showMapButton = false;
                
                if (activeTab === 'products' && matchingProducts.length > 0) {
                    const uniqueBusinesses = Array.from(new Map(matchingProducts.map(p => [p.oficio.id, p.oficio])).values());
                    businessesForMap = uniqueBusinesses;
                    showMapButton = true;
                } else if (activeTab === 'businesses' && matchingBusinesses.length > 0) {
                    businessesForMap = matchingBusinesses;
                    showMapButton = true;
                }

                return (
                    <>
                        <div className="flex items-center gap-1 bg-muted/50 border border-border/30 rounded-full p-1 w-full">
                            <button
                                onClick={() => { setActiveTab('products'); setShowMap(false); }}
                                className={cn(
                                    "flex-1 px-2 py-1.5 rounded-full text-xs font-medium transition-all duration-200 text-center",
                                    activeTab === 'products'
                                        ? "bg-background text-foreground shadow-sm border border-border/40"
                                        : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                Productos
                                <span className="ml-1 text-[10px] text-muted-foreground">{matchingProducts.length}</span>
                            </button>
                            <button
                                onClick={() => { setActiveTab('businesses'); setShowMap(false); }}
                                className={cn(
                                    "flex-1 px-2 py-1.5 rounded-full text-xs font-medium transition-all duration-200 text-center",
                                    activeTab === 'businesses'
                                        ? "bg-background text-foreground shadow-sm border border-border/40"
                                        : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                Negocios
                                <span className="ml-1 text-[10px] text-muted-foreground">{matchingBusinesses.length}</span>
                            </button>
                            <button
                                onClick={() => { setActiveTab('categories'); setShowMap(false); }}
                                className={cn(
                                    "flex-1 px-2 py-1.5 rounded-full text-xs font-medium transition-all duration-200 text-center",
                                    activeTab === 'categories'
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

                        {/* Ver Mapa — debajo de los tabs, solo si aplica al tab actual */}
                        {showMapButton && (
                            <button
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

                        {/* Tab Content */}
                        <div className="animate-in fade-in duration-200">
                            {showMap && showMapButton ? (
                                <div className="animate-in fade-in zoom-in-95 duration-300 h-[50vh] min-h-[350px] max-h-[500px] w-full rounded-2xl overflow-hidden shadow-sm border border-border/40 relative">
                                    <div className="absolute inset-0">
                                        <BusinessMap businesses={businessesForMap} userLocation={userLocation} />
                                    </div>
                                </div>
                            ) : (
                                <>

                                    {/* Productos Tab */}
                                    {activeTab === 'products' && matchingProducts.length > 0 && (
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
                                                                    product.oficio.isOpen ? 'text-green-600' : 'text-red-500'
                                                                }`}>
                                                                    {product.oficio.isOpen ? '● Abierto' : '● Cerrado'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </Card>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Negocios Tab */}
                                    {activeTab === 'businesses' && matchingBusinesses.length > 0 && (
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
                                                                    oficio.isOpen ? 'text-green-600' : 'text-red-500'
                                                                }`}>
                                                                    {oficio.isOpen ? '● Abierto' : '● Cerrado'}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-3 text-xs mt-auto flex-wrap">
                                                                {oficio.canReceiveReviews !== false && (
                                                                    <span className="flex items-center gap-1 text-muted-foreground">
                                                                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                                                        {oficio.avgRating.toFixed(1)} <span className="text-[10px]">({oficio.reviewsCount || 0})</span>
                                                                    </span>
                                                                )}
                                                                {/* Location as clickable text link */}
                                                                {((oficio as any).localidad || (oficio as any).estado) && (
                                                                    <a
                                                                        href={`/oficios/${oficio.category?.slug || 'todos'}?scope=localidad&localidad=${encodeURIComponent((oficio as any).localidad || '')}&estado=${encodeURIComponent((oficio as any).estado || '')}`}
                                                                        onClick={e => e.stopPropagation()}
                                                                        className="flex items-center gap-1 text-muted-foreground hover:text-primary hover:underline transition-colors"
                                                                    >
                                                                        <MapPin className="h-3 w-3" />
                                                                        {[(oficio as any).localidad, (oficio as any).estado].filter(Boolean).join(', ')}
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

                                    {/* Categorías Tab */}
                                    {activeTab === 'categories' && filteredGroups.length > 0 && (
                                        <div className="space-y-4">
                                            {filteredGroups.map(({ groupName, cats }) => {
                                                const isGroupOpen = openGroups[groupName];
                                                return (
                                                    <div key={groupName} className="border border-border/40 rounded-3xl overflow-hidden bg-card/50 shadow-sm transition-all duration-200 hover:border-border/80">
                                                        <button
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
                                                                                        {(!searchTerm || searchTerm.trim().length === 0 || userLoc.scope === 'pais')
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
            })()}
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
