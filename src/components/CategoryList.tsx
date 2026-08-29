"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, MapPin, Star, Send } from "lucide-react";
import { useUserLocation } from "@/hooks/useUserLocation";
import { cn, normalizeText } from "@/lib/utils";
import { NotifyModal } from "@/components/NotifyModal";
import { LocationFilterPanel } from "@/components/LocationFilterPanel";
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
  const [recentCategories, setRecentCategories] = useState<Category[]>([]);

  
  // Business Search State
  const [matchingOficios, setMatchingOficios] = useState<OficioResult[]>([]);
  const [isSearchingOficios, setIsSearchingOficios] = useState(false);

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
            // API now returns { results, pagination } — support both formats for safety
            setMatchingOficios(Array.isArray(data) ? data : (data.results || []));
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
