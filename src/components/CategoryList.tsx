"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronDown, ChevronUp, Search, MapPin, Star, Briefcase, ShoppingBag, DollarSign, Map as MapIcon, List as ListIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CategoryIcon } from "@/components/CategoryIcon";
import { cn, normalizeText } from "@/lib/utils";
import { RequestServiceButton } from "@/components/RequestServiceButton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import dynamic from 'next/dynamic';
import { Button } from "./ui/button";
import { VerifiedBadge } from "@/components/ui/verified-badge";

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
  const initialQuery = searchParams.get('q') || "";
  
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    [groupOrder[0]]: true
  });
  const [recentCategories, setRecentCategories] = useState<Category[]>([]);

  
  // Business Search State
  const [matchingOficios, setMatchingOficios] = useState<OficioResult[]>([]);
  const [isSearchingOficios, setIsSearchingOficios] = useState(false);

  // Filter State
  const [sort, setSort] = useState('none');
  const [isOpen, setIsOpen] = useState(false);
  const [isNear, setIsNear] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [showMap, setShowMap] = useState(false);

  // Get User Location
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
      
      if (searchTerm.length >= 1) { 
        setIsSearchingOficios(true);
        try {
          let url = `/api/search?query=${encodeURIComponent(searchTerm)}`;
          
          if (sort !== 'none') url += `&sort=${sort}`;
          if (isOpen) url += `&open=true`;
          
            // Soft Sort for "Mas Cerca" (Sort by distance, don't filter hard)
          if (isNear) {
              // Override sort to distance if "Mas Cerca" is active
               if (!url.includes('sort=')) url += `&sort=distance`;
          }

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
      } else {
        setMatchingOficios([]);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, sort, isOpen, isNear, userLocation]);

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

  const toggleGroup = (groupName: string) => {
    setOpenGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  // Filter logic for categories
  const filteredGroups = groupOrder.map(groupName => {
    const cats = groupedCategories[groupName] || [];
    if (!searchTerm) return { groupName, cats, hasMatch: true };

    const filteredCats = cats.filter(cat => 
      normalizeText(cat.nombre).includes(normalizeText(searchTerm))
    );
    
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

        {/* Filters Section */}
        <div className="flex flex-wrap gap-2 mt-4 justify-center">
            
            {/* Map Toggle - Only visible when searching and has results */}
            {searchTerm && matchingOficios.length > 0 && (
                <button
                    onClick={() => setShowMap(!showMap)}
                    className={cn(
                        "px-4 py-2 rounded-full text-sm font-medium transition-all border flex items-center gap-2",
                        showMap
                            ? "bg-secondary text-secondary-foreground border-secondary shadow-md" 
                            : "bg-foreground text-background hover:opacity-90 border-transparent shadow-md"
                    )}
                >
                    {showMap ? <ListIcon className="h-4 w-4" /> : <MapIcon className="h-4 w-4" />}
                    {showMap ? "Ver Lista" : "Ver Mapa"}
                </button>
            )}

            {/* Distance Filter (Toggle) */}
            <button
                onClick={() => setIsNear(!isNear)}
                className={cn(
                    "px-4 py-2 rounded-full text-sm font-medium transition-all border flex items-center gap-2",
                    isNear 
                        ? "bg-primary text-primary-foreground border-primary shadow-md" 
                        : "bg-background border-border/60 hover:bg-accent/5 text-muted-foreground"
                )}
            >
                <MapPin className="h-3.5 w-3.5" /> Más Cerca
            </button>

            {[
                { id: 'rating_price', label: 'Mejor Precio', icon: DollarSign },
                { id: 'quality_price', label: 'Calidad-Precio', icon: null },
                { id: 'rating', label: 'Mejor Calificación', icon: Star },
            ].map((filter) => (
                <button
                    key={filter.id}
                    onClick={() => setSort(prev => prev === filter.id ? 'none' : filter.id)}
                    className={cn(
                        "px-4 py-2 rounded-full text-sm font-medium transition-all border flex items-center gap-2",
                        sort === filter.id 
                            ? "bg-primary text-primary-foreground border-primary shadow-md" 
                            : "bg-background border-border/60 hover:bg-accent/5 text-muted-foreground"
                    )}
                >
                    {filter.icon && <filter.icon className="h-3.5 w-3.5" />}
                    {filter.label}
                </button>
            ))}
            
            {/* Open Now Filter (Independent) */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    "px-4 py-2 rounded-full text-sm font-medium transition-all border flex items-center gap-2",
                    isOpen 
                        ? "bg-green-600 text-white border-green-600 shadow-md" 
                        : "bg-background border-border/60 hover:bg-accent/5 text-muted-foreground"
                )}
            >
                Abierto Ahora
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
                <div className="flex flex-wrap gap-2">
                    {recentCategories.map(cat => (
                        <Link 
                            key={cat.slug} 
                            href={`/oficios/${cat.slug}`}
                            onClick={() => saveRecent(cat)} // Update order on click
                            className="px-4 py-2 rounded-full bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors text-sm border border-border/50"
                        >
                            {cat.nombre}
                        </Link>
                    ))}
                </div>
            </div>
        </div>
      )}

      <div className="space-y-4">
        
        {searchTerm && (matchingOficios.length > 0 || filteredGroups.length > 0) ? (
            showMap ? (
                // MAP VIEW GLOBAL
                <div className="animate-in fade-in zoom-in-95 duration-300">
                    <BusinessMap businesses={matchingOficios} userLocation={userLocation} />
                </div>
            ) : (
                <Accordion type="multiple" defaultValue={["categories", "professionals", "products"]} className="space-y-4">

                {/* 1. Categorías Coincidentes */}
                {filteredGroups.length > 0 && (
                    <AccordionItem value="categories" className="border border-border/40 rounded-3xl overflow-hidden bg-card/50 shadow-sm">
                        <AccordionTrigger className="px-6 hover:no-underline py-4">
                            <div className="flex items-center gap-3">
                                <Search className="h-5 w-5 text-primary" />
                                <span className="text-lg font-bold text-left">Categorías Coincidentes</span>
                                <span className="ml-auto mr-2 text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full font-bold">
                                    {filteredGroups.reduce((sum, g) => sum + g.cats.length, 0)}
                                </span>
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-6 pb-6 pt-2">
                             <div className="space-y-6">
                                {filteredGroups.map(({ groupName, cats }) => (
                                    <div key={groupName}>
                                        <h4 className="text-xs font-bold text-muted-foreground mb-3 uppercase tracking-wider pl-1 border-l-2 border-primary/50 ml-1">{groupName}</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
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
                                                            <p className="text-[10px] text-muted-foreground truncate">{cat.cantidad} servicios</p>
                                                        </div>
                                                    </Card>
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                             </div>
                        </AccordionContent>
                    </AccordionItem>
                )}
                
                {/* 2. Profesionales / Negocios */}
                {(() => {
                    // API already filters by relevance (Title, Description, Category, Product)
                    // So we display all matching oficios returned by the server.
                    const professionalsToDisplay = matchingOficios;

                    if (professionalsToDisplay.length === 0) return null;

                    return (
                    <AccordionItem value="professionals" className="border border-border/40 rounded-3xl overflow-hidden bg-card/50 shadow-sm">
                        <AccordionTrigger className="px-6 hover:no-underline py-4">
                            <div className="flex items-center gap-3">
                                <Briefcase className="h-5 w-5 text-primary" />
                                <span className="text-lg font-bold text-left">Oficios / Servicios</span>
                                <span className="ml-auto mr-2 text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full font-bold">
                                    {professionalsToDisplay.length}
                                </span>
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-6 pb-6 pt-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {professionalsToDisplay.map((oficio) => (
                                    <Card key={oficio.id} className="group hover:shadow-xl transition-all duration-300 border-border/40 bg-card rounded-3xl overflow-hidden hover:-translate-y-1 flex flex-col h-full">
                                        <div className="p-6 pb-4 flex-1">
                                            <div className="flex justify-between items-start mb-2">
                                                <div className="flex-1 min-w-0 pr-2">
                                                    <div className="flex items-center gap-1.5 mb-1">
                                                        <h3 className="text-xl font-bold tracking-tight group-hover:text-primary transition-colors truncate">{oficio.titulo}</h3>
                                                        {oficio.verified && <VerifiedBadge className="h-5 w-5" />}
                                                    </div>
                                                </div>
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase shrink-0 ${oficio.isOpen ? 'bg-green-100 text-green-600 border border-green-200' : 'bg-red-100 text-red-600 border border-red-200'}`}>
                                                    {oficio.isOpen ? 'ABIERTO' : 'CERRADO'}
                                                </span>
                                            </div>
                                            <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-3">{oficio.descripcion}</p>

                                            <div className="flex items-center gap-4 text-sm mt-auto">
                                                {oficio.canReceiveReviews !== false && (
                                                    <div className="flex items-center gap-1.5 text-yellow-700 font-bold bg-yellow-100 px-2.5 py-1 rounded-full border border-yellow-200/50">
                                                        <Star className="h-3.5 w-3.5 fill-current" /> {oficio.avgRating.toFixed(1)}
                                                    </div>
                                                )}
                                                {oficio.distance !== null && oficio.distance !== undefined && (
                                                    <div className="flex items-center gap-1.5 text-muted-foreground bg-secondary px-2.5 py-1 rounded-full font-medium border border-border/50">
                                                        <MapPin className="h-3.5 w-3.5" /> {oficio.distance} km
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        
                                        <div className="px-5 pb-5 pt-0 mt-auto flex justify-between items-center gap-2 border-t border-border/10 bg-transparent">
                                            <div className="flex-1">
                                                <RequestServiceButton 
                                                    oficioId={oficio.id} 
                                                    oficioName={oficio.titulo}
                                                    canReceiveRequest={oficio.canReceiveRequest}
                                                    ownerId={oficio.ownerId}
                                                    className="w-full rounded-full bg-white hover:bg-gray-100 text-black font-medium text-sm h-10 shadow-sm border border-border/60 hover:border-gray-300 transition-colors" 
                                                />
                                            </div>
                                            <div className="shrink-0">
                                                <Button variant="default" asChild className="rounded-full bg-zinc-800 hover:bg-zinc-700 text-white h-10 px-5 font-medium text-sm shadow-sm border border-transparent transition-colors">
                                                    <Link href={`/profile/${oficio.ownerId}`}>Ver Perfil</Link>
                                                </Button>
                                            </div>
                                        </div>
                                    </Card>
                                ))}
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                    );
                })()}

                {/* 3. Productos / Servicios */}
                {(() => {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const foundProducts = matchingOficios.flatMap(o => 
                        (o.catalog || []).filter((item: any) => 
                            normalizeText(item.name).includes(normalizeText(searchTerm)) || 
                            normalizeText(item.description || "").includes(normalizeText(searchTerm))
                        ).map((item: any) => ({ ...item, ownerId: o.ownerId, ownerName: o.titulo }))
                    );

                    if (foundProducts.length === 0) return null;

                    return (
                        <AccordionItem value="products" className="border border-border/40 rounded-3xl overflow-hidden bg-card/50 shadow-sm">
                            <AccordionTrigger className="px-6 hover:no-underline py-4">
                                <div className="flex items-center gap-3">
                                    <ShoppingBag className="h-5 w-5 text-primary" />
                                    <span className="text-lg font-bold text-left">Productos / Servicios</span>
                                    <span className="ml-auto mr-2 text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full font-bold">
                                        {foundProducts.length}
                                    </span>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="px-6 pb-6 pt-2">
                                <div className="flex flex-col gap-2">
                                    {foundProducts.map((prod, idx) => (
                                        <Card key={idx} className="p-3 flex items-center justify-between hover:shadow-md transition-all border-border/40 hover:border-primary/50 group">
                                            <div className="flex flex-col gap-0.5 min-w-0">
                                                <h4 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors truncate">{prod.name}</h4>
                                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                    <Briefcase className="h-3 w-3" />
                                                    <span className="truncate max-w-[150px]">{prod.ownerName}</span>
                                                </div>
                                            </div>
                                            
                                            <div className="flex items-center gap-3 shrink-0">
                                                {prod.price > 0 && (
                                                    <span className="text-xs font-bold text-green-600 bg-green-100 px-2 py-1 rounded-full">
                                                        ${prod.price}
                                                    </span>
                                                )}
                                                <Link href={`/profile/${prod.ownerId}`} className="text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 px-3 py-1.5 rounded-full transition-colors">
                                                    Ver Perfil
                                                </Link>
                                            </div>
                                        </Card>
                                    ))}
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    );
                })()}

            </Accordion>
            )
        ) : (
            // VISTA ORIGINAL (SIN BÚSQUEDA)
            filteredGroups.map(({ groupName, cats }) => {
                const isOpen = openGroups[groupName];
                return (
                    <div key={groupName} className="border border-border/40 rounded-3xl overflow-hidden bg-card/50 shadow-sm transition-all duration-200 hover:border-border/80">
                        <button
                            onClick={() => toggleGroup(groupName)}
                            className={cn(
                                "w-full flex items-center justify-between p-5 md:p-6 text-left transition-colors hover:bg-accent/5"
                            )}
                        >
                            <div className="flex items-center gap-4">
                                <div className={cn(
                                    "h-10 w-10 rounded-full flex items-center justify-center transition-colors shrink-0",
                                    isOpen ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                                )}>
                                    {isOpen ? <ChevronUp className="h-6 w-6" /> : <ChevronDown className="h-6 w-6" />}
                                </div>
                                <h2 className="text-lg md:text-xl font-bold tracking-tight">{groupName}</h2>
                            </div>
                            <span className="text-xs font-medium bg-secondary/80 text-secondary-foreground px-3 py-1.5 rounded-full ml-2 shrink-0">
                                {cats.length} servicios
                            </span>
                        </button>

                        {isOpen && (
                            <div className="p-6 pt-0 animate-in slide-in-from-top-2 duration-200">
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mt-2">
                                    {cats.map((cat) => (
                                        <Link 
                                            key={cat.slug} 
                                            href={`/oficios/${cat.slug}`} 
                                            onClick={() => saveRecent(cat)}
                                            className="group"
                                        >
                                            <Card className="h-full bg-background/50 border-border/40 hover:border-primary/50 hover:bg-accent/5 transition-all duration-200 flex items-center p-4 gap-4 rounded-2xl">
                                                <div className="p-2.5 rounded-full bg-secondary/50 text-foreground group-hover:scale-110 group-hover:bg-primary/10 group-hover:text-primary transition-all duration-200 shrink-0">
                                                    <CategoryIcon slug={cat.slug} className="h-5 w-5" />
                                                </div>
                                                <div className="overflow-hidden">
                                                    <h3 className="font-semibold text-sm capitalize truncate group-hover:text-primary transition-colors">{cat.nombre}</h3>
                                                    <p className="text-xs text-muted-foreground truncate">{cat.cantidad} profesionales</p>
                                                </div>
                                            </Card>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                );
            })
        )}

        {filteredGroups.length === 0 && !searchTerm && (
            <div className="text-center py-12 text-muted-foreground">
                No hay categorías disponibles.
            </div>
        )}
        
        {searchTerm && matchingOficios.length === 0 && filteredGroups.length === 0 && (
             <div className="text-center py-12 text-muted-foreground">
                No se encontraron resultados para &quot;{searchTerm}&quot;
             </div>
        )}

      </div>
    </div>
  );
}
