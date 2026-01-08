"use client";

import { useState, useEffect, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search, MapPin, Star, Filter, ChevronDown, ChevronUp, DollarSign, Map as MapIcon, List as ListIcon, Briefcase } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { normalizeText } from "@/lib/utils";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
            {/* Header Moderno */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-6 border-b border-border/40 pb-6">
                <div>
                    <h1 className="text-4xl md:text-5xl font-bold capitalize mb-2 tracking-tight">{categorySlug.replace(/-/g, ' ')}</h1>
                    <p className="text-muted-foreground text-lg">
                        {results.length} profesionales disponibles cerca de ti
                    </p>
                </div>
                
                <div className="flex gap-3">
                    <Button 
                        variant="default" 
                        onClick={() => setShowMap(!showMap)} 
                        className={`rounded-full h-10 px-6 gap-2 transition-all ${showMap ? 'bg-secondary text-secondary-foreground hover:bg-secondary/80' : 'bg-foreground text-background hover:bg-foreground/90'}`}
                    >
                        {showMap ? <ListIcon className="h-4 w-4" /> : <MapIcon className="h-4 w-4" />}
                        {showMap ? "Ver Lista" : "Ver Mapa"}
                    </Button>

                    <Button variant="outline" onClick={() => router.push('/categorias')} className="rounded-full border-border/60 hover:bg-accent/10 h-10 px-6">
                        Cambiar Servicio
                    </Button>
                </div>
            </div>

            {/* Barra de Búsqueda y Ordenamiento Unificada */}
            <div className={`mb-10 max-w-4xl mx-auto transition-all duration-300 ${showMap ? 'opacity-50 pointer-events-none scale-95 hidden' : ''}`}>
                <div className="flex flex-col gap-4 max-w-lg mx-auto">
                    
                    {/* Search Input */}
                    <div className="relative w-full">
                        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input 
                            placeholder="¿Qué servicio buscas?" 
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setShowDropdown(true);
                            }}
                            onFocus={() => setShowDropdown(true)}
                            onKeyDown={(e) => { 
                                if (e.key === 'Enter') { 
                                    setDebouncedQuery(query); // Force update immediately
                                    setShowDropdown(false); 
                                } 
                            }}
                            className="pl-12 h-14 bg-secondary/40 border border-border text-lg rounded-full shadow-sm hover:border-primary/50 focus-visible:bg-background focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary/20 placeholder:text-muted-foreground/60 w-full transition-all"
                        />
                        
                        {/* Live Search Dropdown */}
                        {showDropdown && query && (
                            <div className="absolute z-20 w-full mt-2 bg-card rounded-2xl shadow-xl border border-border/40 max-h-60 overflow-y-auto left-0 top-full">
                                {loading ? (
                                    <div className="p-5 text-center text-muted-foreground text-sm flex items-center justify-center gap-2">
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                                        Buscando...
                                    </div>
                                ) : (
                                    <>
                                        {results
                                            .filter(r => normalizeText(r.titulo).includes(normalizeText(query)))
                                            .map((r) => (
                                                <button
                                                    key={r.id}
                                                    className="w-full text-left px-5 py-3.5 hover:bg-accent/5 transition-colors flex items-center gap-3 border-b border-border/20 last:border-0"
                                                    onClick={() => {
                                                        setQuery(r.titulo);
                                                        setDebouncedQuery(r.titulo); // Update logic
                                                        setShowDropdown(false);
                                                    }}
                                                >
                                                    <Search className="h-4 w-4 text-muted-foreground" />
                                                    {r.titulo}
                                                </button>
                                            ))}
                                        {results.filter(r => normalizeText(r.titulo).includes(normalizeText(query))).length === 0 && (
                                            <div className="p-5 text-center text-muted-foreground text-sm">
                                                No se encontraron coincidencias
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Search Button */}
                    <Button onClick={() => { setShowDropdown(false); fetchResults(); }} className="w-full rounded-full h-12 text-lg font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-md">
                        Buscar
                    </Button>
                </div>

                {/* New Filters Section */}
                <div className="flex flex-wrap gap-3 mt-6 justify-center">
                    {/* Distance Filter (Toggle) */}
                    <button
                        onClick={() => {
                            const newIsNear = !isNear;
                            setIsNear(newIsNear);
                        }}
                        className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all border ${
                            isNear 
                                ? 'bg-primary text-primary-foreground border-primary shadow-md' 
                                : 'bg-background border-border/40 hover:bg-accent/10 text-muted-foreground'
                        } flex items-center gap-2`}
                    >
                        <MapPin className="h-4 w-4" /> Más Cerca
                    </button>

                    {[
                        { id: 'rating_price', label: 'Mejor Precio', icon: DollarSign },
                        { id: 'quality_price', label: 'Calidad-Precio', icon: null },
                        { id: 'rating', label: 'Mejor Calificación', icon: Star },
                    ].map((filter) => (
                        <button
                            key={filter.id}
                            onClick={() => setSort(prev => prev === filter.id ? 'none' : filter.id)}
                            className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all border ${
                                sort === filter.id 
                                    ? 'bg-primary text-primary-foreground border-primary shadow-md' 
                                    : 'bg-background border-border/40 hover:bg-accent/10 text-muted-foreground'
                            } flex items-center gap-2`}
                        >
                            {filter.icon && <filter.icon className="h-4 w-4" />}
                            {filter.label}
                        </button>
                    ))}
                    
                    {/* Open Now Filter (Independent) */}
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all border ${
                            isOpen 
                                ? 'bg-green-600 text-white border-green-600 shadow-md' 
                                : 'bg-background border-border/40 hover:bg-accent/10 text-muted-foreground'
                        }`}
                    >
                        Abierto Ahora
                    </button>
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
                // LIST VIEW
                <div className="bg-card rounded-[2rem] border border-border/40 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <button 
                        onClick={() => setShowResults(!showResults)}
                        className="w-full flex items-center justify-between p-6 hover:bg-accent/5 transition-colors"
                    >
                        <div className="flex items-center gap-3">
                            <Briefcase className="h-5 w-5 text-primary" />
                            <h2 className="text-lg font-bold">Oficios / Servicios</h2>
                            <span className="bg-secondary text-secondary-foreground text-xs font-bold px-2.5 py-1 rounded-full">{results.length}</span>
                        </div>
                        {showResults ? <ChevronUp className="h-5 w-5 text-muted-foreground" /> : <ChevronDown className="h-5 w-5 text-muted-foreground" />}
                    </button>
                    
                    {showResults && (
                        <div className="p-6 pt-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {results.map((oficio) => (
                                <Card key={oficio.id} className="group hover:shadow-xl transition-all duration-300 border border-border/60 bg-card rounded-3xl overflow-hidden hover:-translate-y-1">
                                    <CardHeader className="p-6 pb-4">
                                        <div className="flex justify-between items-start mb-2">
                                            <CardTitle className="text-xl font-bold tracking-tight group-hover:text-primary transition-colors truncate pr-2 flex-1 min-w-0 flex items-center gap-1">
                                                {oficio.titulo}
                                                {oficio.verified && <VerifiedBadge className="h-4 w-4 text-blue-500 shrink-0" />}
                                            </CardTitle>
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase shrink-0 ${oficio.isOpen ? 'bg-green-100 text-green-600 border border-green-200' : 'bg-red-100 text-red-600 border border-red-200'}`}>
                                                {oficio.isOpen ? 'ABIERTO' : 'CERRADO'}
                                            </span>
                                        </div>
                                        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">{oficio.descripcion}</p>
                                    </CardHeader>
                                    <CardContent className="p-6 pt-0">
                                        <div className="flex items-center gap-4 text-sm mt-2">
                                            {(oficio.canReceiveReviews ?? true) && (
                                                <div className="flex items-center gap-1.5 text-yellow-700 font-bold bg-yellow-100 px-2.5 py-1 rounded-full border border-yellow-200/50">
                                                    <Star className="h-3.5 w-3.5 fill-current" /> {oficio.avgRating.toFixed(1)}
                                                </div>
                                            )}
                                            {oficio.distance !== null && (
                                                <div className="flex items-center gap-1.5 text-muted-foreground bg-secondary px-2.5 py-1 rounded-full font-medium">
                                                    <MapPin className="h-3.5 w-3.5" /> {oficio.distance} km
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                    <CardFooter className="px-5 pb-5 pt-0 mt-auto flex justify-between items-center gap-2 border-t border-border/10 bg-transparent">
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
                                    </CardFooter>
                                </Card>
                            ))}
                        </div>
                    )}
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