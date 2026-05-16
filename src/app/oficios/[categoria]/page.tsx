"use client";

import { useState, useEffect, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Search, MapPin, Star, Map as MapIcon, List as ListIcon } from 'lucide-react';
import { normalizeText } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RequestServiceButton } from "@/components/RequestServiceButton";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import dynamic from 'next/dynamic';

const BusinessMap = dynamic(() => import('@/components/BusinessMap').then(mod => mod.BusinessMap), {
  ssr: false,
  loading: () => <div className="h-[600px] w-full bg-secondary/20 animate-pulse rounded-3xl" />
});

interface OficioResult {
    id: number;
    ownerId: number;
    titulo: string;
    descripcion: string;
    avgRating: number;
    distance: number | null;
    minPrice: number;
    isOpen: boolean;
    latitud: number | null;
    longitud: number | null;
    canReceiveRequest?: boolean;
    canReceiveReviews?: boolean;
    verified: boolean;
}

export default function SearchResultsPage() {
    const pathname = usePathname();
    const categorySlug = pathname.split('/').pop() || '';
    
    const [results, setResults] = useState<OficioResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [sort, setSort] = useState('none');
    const [query, setQuery] = useState('');
    const [debouncedQuery, setDebouncedQuery] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);
    const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [isNear, setIsNear] = useState(false);
    const [showMap, setShowMap] = useState(false);
    const [showResults, setShowResults] = useState(true); // Control accordion visibility

    // Debounce query
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedQuery(query);
        }, 500);

        return () => clearTimeout(timer);
    }, [query]);

    useEffect(() => {
        // Try to load from storage first
        try {
            const saved = sessionStorage.getItem('userLocation');
            if (saved) {
                setUserLocation(JSON.parse(saved));
            }
        } catch (e) {
            console.error("Error reading location from storage", e);
        }

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const loc = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                    };
                    setUserLocation(loc);
                    try {
                        sessionStorage.setItem('userLocation', JSON.stringify(loc));
                    } catch (e) {
                        console.error("Error saving location", e);
                    }
                },
                (error) => {
                    console.error("Fallo al obtener ubicación:", error);
                }
            );
        }
    },[]);

    const fetchResults = useCallback(async () => {
        setLoading(true);
        
        let url = `/api/search?category=${categorySlug}&sort=${sort}`;
        
        // Use debouncedQuery for fetching
        if (debouncedQuery) url += `&query=${debouncedQuery}`;
        if (userLocation) url += `&userLat=${userLocation.lat}&userLon=${userLocation.lng}`;
        if (isOpen) url += `&open=true`;
        if (isNear) url += `&maxDistance=10`; // 10km radius for "Near me"

        try {
            const res = await fetch(url);
            const data = await res.json();
            
            if (res.ok) {
                setResults(data);
            } else {
                console.error("Error al buscar:", data.error);
                setResults([]);
            }
        } catch (e) {
            console.error("Fallo de red:", e);
        } finally {
            setLoading(false);
        }
    }, [categorySlug, sort, debouncedQuery, userLocation, isOpen, isNear]);

    useEffect(() => {
        fetchResults();
    }, [fetchResults]);

    const [categories, setCategories] = useState<{id: number, name: string, slug: string}[]>([]);
    const [categorySearch, setCategorySearch] = useState('');
    const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
    const router = useRouter();

    useEffect(() => {
        // Fetch Categories
        fetch('/api/categories')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) setCategories(data);
            })
            .catch(err => console.error("Error loading categories:", err));
    }, []);

    // Initialize category search with current category name
    useEffect(() => {
        if (categorySlug) {
            setCategorySearch(categorySlug.replace(/-/g, ' '));
        }
    }, [categorySlug]);

    return (
        <div className="container mx-auto p-4 md:p-8 min-h-screen">
            {/* Header Compacto */}
            <div className="flex items-center justify-between mb-3 gap-3">
                <h1 className="text-xl font-bold capitalize tracking-tight truncate">{categorySlug.replace(/-/g, ' ')}</h1>
                
                <div className="flex gap-2 shrink-0">
                    <Button 
                        variant="default" 
                        onClick={() => setShowMap(!showMap)} 
                        className={`rounded-full h-8 px-4 gap-1.5 text-xs transition-all ${showMap ? 'bg-secondary text-secondary-foreground hover:bg-secondary/80' : 'bg-foreground text-background hover:bg-foreground/90'}`}
                    >
                        {showMap ? <ListIcon className="h-3.5 w-3.5" /> : <MapIcon className="h-3.5 w-3.5" />}
                        {showMap ? "Ver Lista" : "Ver Mapa"}
                    </Button>

                    <Button variant="outline" onClick={() => router.push('/categorias')} className="rounded-full border-border/60 hover:bg-accent/10 h-8 px-4 text-xs">
                        Cambiar Servicio
                    </Button>
                </div>
            </div>

            {/* Filtros */}
            <div className={`mb-3 transition-all duration-300 ${showMap ? 'hidden' : ''}`}>
                <div className="flex overflow-x-auto scrollbar-hide gap-1.5 pb-1 w-full">
                    {/* Abierto Ahora — primero */}
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all border flex items-center gap-1 whitespace-nowrap shrink-0 ${
                            isOpen 
                                ? 'bg-green-600 text-white border-green-600 shadow-sm' 
                                : 'bg-background border-border/40 hover:bg-accent/10 text-muted-foreground'
                        }`}
                    >
                        Abierto Ahora
                    </button>

                    {/* Más Cerca */}
                    <button
                        onClick={() => {
                            const newIsNear = !isNear;
                            setIsNear(newIsNear);
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all border flex items-center gap-1 whitespace-nowrap shrink-0 ${
                            isNear 
                                ? 'bg-primary text-primary-foreground border-primary shadow-sm' 
                                : 'bg-background border-border/40 hover:bg-accent/10 text-muted-foreground'
                        }`}
                    >
                        <MapPin className="h-2.5 w-2.5" /> Más Cerca
                    </button>

                    {/* Mejor Calificación, Calidad-Precio */}
                    {[
                        { id: 'rating', label: 'Mejor Calificación', icon: Star },
                        { id: 'quality_price', label: 'Calidad-Precio', icon: null },
                    ].map((filter) => (
                        <button
                            key={filter.id}
                            onClick={() => setSort(prev => prev === filter.id ? 'none' : filter.id)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all border flex items-center gap-1 whitespace-nowrap shrink-0 ${
                                sort === filter.id 
                                    ? 'bg-primary text-primary-foreground border-primary shadow-sm' 
                                    : 'bg-background border-border/40 hover:bg-accent/10 text-muted-foreground'
                            }`}
                        >
                            {filter.icon && <filter.icon className="h-2.5 w-2.5" />}
                            {filter.label}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center items-center py-32">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
            ) : showMap ? (
                // MAP VIEW
                <div className="animate-in fade-in zoom-in-95 duration-300">
                    <BusinessMap businesses={results} userLocation={userLocation} />
                </div>
            ) : (
                // LIST VIEW
                <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {results.map((oficio) => (
                        <div
                            key={oficio.id}
                            onClick={() => router.push(`/profile/${oficio.ownerId}?oficioId=${oficio.id}`)}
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

                                    <div className="flex items-center gap-3 text-xs flex-wrap">
                                        {(oficio.canReceiveReviews ?? true) && (
                                            <span className="flex items-center gap-1 text-muted-foreground">
                                                <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                                {oficio.avgRating.toFixed(1)}
                                            </span>
                                        )}
                                        {oficio.distance !== null && (
                                            <span className="flex items-center gap-1 text-muted-foreground">
                                                <MapPin className="h-3 w-3" />
                                                {oficio.distance} km
                                            </span>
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
            
            {results.length === 0 && !loading && (
                <div className="text-center py-24 bg-secondary/10 rounded-3xl border border-border/40 border-dashed">
                    <p className="text-xl text-muted-foreground mb-4">No se encontraron resultados para tu búsqueda.</p>
                    <Button variant="outline" onClick={() => { setQuery(''); setSort('none'); }} className="rounded-full">
                        Limpiar filtros
                    </Button>
                </div>
            )}
        </div>
    );
}