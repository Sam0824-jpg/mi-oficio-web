"use client";

import { useState, useEffect, useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { MapPin, Star, Map as MapIcon, List as ListIcon, ArrowLeft } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { OficioSearchCard } from "@/components/OficioSearchCard";
import { useUserLocation, LocationScope } from "@/hooks/useUserLocation";
import { LocationFilterPanel } from "@/components/LocationFilterPanel";
import dynamic from 'next/dynamic';

const BusinessMap = dynamic(() => import('@/components/BusinessMap').then(mod => mod.BusinessMap), {
  ssr: false,
  loading: () => <div className="h-[600px] w-full bg-secondary/20 animate-pulse rounded-3xl" />,
});

interface OficioResult {
    id: number;
    ownerId: number;
    titulo: string;
    descripcion: string;
    avgRating: number;
    reviewsCount?: number;
    distance: number | null;
    localidad: string | null;
    estado: string | null;
    pais: string | null;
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
    const router = useRouter();
    const searchParamsHook = useSearchParams();
    const categorySlug = pathname.split('/').pop() || '';

    const [results, setResults] = useState<OficioResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [sort, setSort] = useState('none');
    const [isOpen, setIsOpen] = useState(false);
    const [showMap, setShowMap] = useState(false);
    const [isNear, setIsNear] = useState(false);
    const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);

    useEffect(() => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setUserLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
                },
                (error) => console.error("Error getting location:", error)
            );
        }
    }, []);

    const userLoc = useUserLocation();
    const [selectedLocalidades, setSelectedLocalidades] = useState<string[]>([]);
    const [showLocalidadPanel, setShowLocalidadPanel] = useState(false);

    useEffect(() => {
        const scopeParam = searchParamsHook.get('scope') as LocationScope | null;
        const localidadParam = searchParamsHook.get('localidad');
        const estadoParam = searchParamsHook.get('estado');
        if (scopeParam) userLoc.setScope(scopeParam);
        if (localidadParam && estadoParam) userLoc.setManual(localidadParam, estadoParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const toggleLocalidad = (loc: string) => {
        setSelectedLocalidades(prev =>
            prev.includes(loc) ? prev.filter(l => l !== loc) : [...prev, loc]
        );
    };

    const buildLocationParams = useCallback(() => {
        const params = new URLSearchParams();
        params.set('scope', userLoc.scope);
        if (userLoc.estado) params.set('estado', userLoc.estado);
        if (userLoc.localidad) {
            const all = [userLoc.localidad, ...selectedLocalidades].filter(Boolean);
            params.set('localidades', all.join(','));
            params.set('localidad', userLoc.localidad);
        }
        return params.toString();
    }, [userLoc.scope, userLoc.estado, userLoc.localidad, selectedLocalidades]);

    const fetchResults = useCallback(async () => {
        setLoading(true);

        const locationQs = buildLocationParams();
        let url = `/api/search?category=${categorySlug}`;
        if (locationQs) url += `&${locationQs}`;

        if (isNear) {
            url += `&sort=distance`;
        } else if (sort !== 'none') {
            url += `&sort=${sort}`;
        }
        if (userLocation) {
            url += `&userLat=${userLocation.lat}&userLon=${userLocation.lng}`;
        }

        if (isOpen) url += `&open=true`;

        try {
            const res = await fetch(url);
            const data = await res.json();
            if (res.ok) {
                setResults(Array.isArray(data) ? data : (data.results || []));
            } else {
                console.error("Error al buscar:", data.error);
                setResults([]);
            }
        } catch (e) {
            console.error("Fallo de red:", e);
        } finally {
            setLoading(false);
        }
    }, [categorySlug, sort, isOpen, isNear, userLocation, buildLocationParams, userLoc.scope, userLoc.localidad, userLoc.estado, selectedLocalidades]);

    useEffect(() => {
        fetchResults();
    }, [fetchResults]);

    return (
        <div className="container mx-auto p-4 md:p-8 min-h-screen">
            {/* Header */}
            <div className="flex flex-col gap-2 mb-3">
                <div className="flex items-center gap-3">
                    <Button variant="outline" size="icon" onClick={() => router.back()} className="rounded-full border-border/60 hover:bg-accent/10 h-8 w-8 shrink-0">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <h1 className="text-xl font-bold capitalize tracking-tight">{categorySlug.replace(/-/g, ' ')}</h1>
                </div>

                <div className="flex gap-2">
                    <Button
                        variant="default"
                        onClick={() => setShowMap(!showMap)}
                        className={`rounded-full h-8 px-4 gap-1.5 text-xs transition-all flex-1 sm:flex-none ${showMap ? 'bg-secondary text-secondary-foreground hover:bg-secondary/80' : 'bg-foreground text-background hover:bg-foreground/90'}`}
                    >
                        {showMap ? <ListIcon className="h-3.5 w-3.5" /> : <MapIcon className="h-3.5 w-3.5" />}
                        {showMap ? "Ver Lista" : "Ver Mapa"}
                    </Button>
                </div>
            </div>

            {/* Filtros de resultados */}
            <div className={`mb-3 transition-all duration-300 ${showMap ? 'hidden' : ''}`}>
                <div className="flex gap-1.5 pb-1 w-full">
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className={`flex-1 justify-center px-1.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-medium transition-all border flex items-center gap-1 shrink-0 ${
                            isOpen
                                ? 'bg-green-600 text-white border-green-600 shadow-sm'
                                : 'bg-background border-border/40 hover:bg-accent/10 text-muted-foreground'
                        }`}
                    >
                        Abierto Ahora
                    </button>
                    <button
                        onClick={() => setIsNear(!isNear)}
                        className={`flex-1 justify-center px-1.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-medium transition-all border flex items-center gap-1 shrink-0 ${
                            isNear
                                ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                                : 'bg-background border-border/40 hover:bg-accent/10 text-muted-foreground'
                        }`}
                    >
                        <MapPin className="h-3 w-3" /> Más Cerca
                    </button>
                    {[
                        { id: 'rating', label: 'Mejor Calificación', icon: Star },
                    ].map((filter) => (
                        <button
                            key={filter.id}
                            onClick={() => setSort(prev => prev === filter.id ? 'none' : filter.id)}
                            className={`flex-1 justify-center px-1.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-medium transition-all border flex items-center gap-1 shrink-0 ${
                                sort === filter.id
                                    ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                                    : 'bg-background border-border/40 hover:bg-accent/10 text-muted-foreground'
                            }`}
                        >
                            <filter.icon className="h-3 w-3" /> {filter.label}
                        </button>
                    ))}
                </div>
            </div>

            <LocationFilterPanel
                location={userLoc}
                selectedLocalidades={selectedLocalidades}
                onToggleLocalidad={toggleLocalidad}
                open={showLocalidadPanel}
                onOpenChange={setShowLocalidadPanel}
                onApply={() => { setShowLocalidadPanel(false); fetchResults(); }}
                mapCenter={userLocation ? [userLocation.lat, userLocation.lng] : undefined}
            />

            {loading ? (
                <div className="flex justify-center items-center py-32">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
            ) : showMap ? (
                <div className="animate-in fade-in zoom-in-95 duration-300">
                    <BusinessMap businesses={results} userLocation={null} />
                </div>
            ) : (
                <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {results.map((oficio) => (
                        <OficioSearchCard
                            key={oficio.id}
                            oficio={oficio}
                            categorySlug={categorySlug}
                        />
                    ))}
                </div>
            )}

            {results.length === 0 && !loading && (
                <div className="text-center py-24 bg-secondary/10 rounded-3xl border border-border/40 border-dashed">
                    <p className="text-xl text-muted-foreground mb-2">No se encontraron resultados.</p>
                    <p className="text-sm text-muted-foreground mb-4">
                        {userLoc.localidad
                            ? `Prueba ampliando el alcance o cambiando la localidad.`
                            : `Selecciona una ubicación para ver resultados cercanos.`
                        }
                    </p>
                    <div className="flex gap-2 justify-center">
                        <Button variant="outline" onClick={() => { userLoc.setScope('pais'); fetchResults(); }} className="rounded-full text-xs">
                            Ver en todo el país
                        </Button>
                        <Button variant="outline" onClick={() => { setSort('none'); setIsOpen(false); }} className="rounded-full text-xs">
                            Limpiar filtros
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}