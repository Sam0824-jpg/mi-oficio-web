"use client";

import { useState, useEffect, useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, MapPin, Star, Map as MapIcon, List as ListIcon, ChevronDown, ChevronUp, Navigation, Check, Loader2, Edit } from 'lucide-react';
import { normalizeText } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RequestServiceButton } from "@/components/RequestServiceButton";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { useUserLocation, LocationScope } from "@/hooks/useUserLocation";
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
    const [query, setQuery] = useState('');
    const [debouncedQuery, setDebouncedQuery] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [showMap, setShowMap] = useState(false);

    // Location state (NEW - locality based)
    const userLoc = useUserLocation();
    const [selectedLocalidades, setSelectedLocalidades] = useState<string[]>([]);
    const [showLocalidadPanel, setShowLocalidadPanel] = useState(false);
    const [manualLocalidad, setManualLocalidad] = useState('');
    const [manualEstado, setManualEstado] = useState('');
    const [showManualInput, setShowManualInput] = useState(false);

    // Read initial scope/localidad from URL params (e.g. from clicking a location link)
    useEffect(() => {
        const scopeParam = searchParamsHook.get('scope') as LocationScope | null;
        const localidadParam = searchParamsHook.get('localidad');
        const estadoParam = searchParamsHook.get('estado');
        if (scopeParam) userLoc.setScope(scopeParam);
        if (localidadParam && estadoParam) userLoc.setManual(localidadParam, estadoParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Debounce query
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedQuery(query), 500);
        return () => clearTimeout(timer);
    }, [query]);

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
        let url = `/api/search?category=${categorySlug}&sort=${sort}${locationQs ? `&${locationQs}` : ''}`;

        if (debouncedQuery) url += `&query=${debouncedQuery}`;
        if (isOpen) url += `&open=true`;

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
    }, [categorySlug, sort, debouncedQuery, isOpen, buildLocationParams]);

    useEffect(() => {
        fetchResults();
    }, [fetchResults]);

    const [categories, setCategories] = useState<{id: number, name: string, slug: string}[]>([]);
    const [categorySearch, setCategorySearch] = useState('');

    useEffect(() => {
        fetch('/api/categories')
            .then(res => res.json())
            .then(data => { if (Array.isArray(data)) setCategories(data); })
            .catch(err => console.error("Error loading categories:", err));
    }, []);

    useEffect(() => {
        if (categorySlug) setCategorySearch(categorySlug.replace(/-/g, ' '));
    }, [categorySlug]);

    // Format location label for display
    const locationLabel =
        userLoc.scope === 'pais'
            ? (userLoc.pais || 'Todo el País')
            : userLoc.scope === 'estado'
                ? (userLoc.estado || 'Seleccionar Estado')
                : userLoc.localidad
                    ? [userLoc.localidad, userLoc.estado].filter(Boolean).join(', ')
                    : 'Seleccionar ubicación';

    return (
        <div className="container mx-auto p-4 md:p-8 min-h-screen">
            {/* Header */}
            <div className="flex flex-col gap-2 mb-3">
                <h1 className="text-xl font-bold capitalize tracking-tight">{categorySlug.replace(/-/g, ' ')}</h1>

                <div className="flex gap-2">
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

            {/* Location Scope Selector */}
            <div className="mb-3">
                <button
                    onClick={() => setShowLocalidadPanel(v => !v)}
                    className="flex items-center gap-1.5 text-sm text-primary font-medium hover:underline transition-all"
                >
                    <MapPin className="h-4 w-4" />
                    <span>{locationLabel}</span>
                    {selectedLocalidades.length > 0 && (
                        <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-semibold">
                            +{selectedLocalidades.length} vecinas
                        </span>
                    )}
                    {showLocalidadPanel ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>

                {showLocalidadPanel && (
                    <div className="mt-3 p-4 bg-card border border-border/50 rounded-2xl shadow-lg space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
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
                                        {s === 'localidad' ? '📍 Mi Localidad' : s === 'estado' ? '🗺️ Mi Estado' : '🌎 Todo el País'}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* GPS / Manual buttons */}
                        <div className="flex gap-2 flex-wrap">
                            <button
                                onClick={() => { userLoc.detectFromGPS(); setShowManualInput(false); }}
                                disabled={userLoc.loading}
                                className="flex items-center gap-1.5 text-xs text-primary border border-primary/30 px-3 py-1.5 rounded-full hover:bg-primary/5 transition-all disabled:opacity-60"
                            >
                                {userLoc.loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Navigation className="h-3 w-3" />}
                                Usar mi ubicación
                            </button>
                            <button
                                onClick={() => setShowManualInput(v => !v)}
                                className="flex items-center gap-1.5 text-xs text-muted-foreground border border-border/50 px-3 py-1.5 rounded-full hover:bg-accent/10 transition-all"
                            >
                                <Edit className="h-3 w-3" /> Escribir manualmente
                            </button>
                        </div>

                        {showManualInput && (
                            <div className="flex gap-2 animate-in fade-in duration-200">
                                <input
                                    type="text"
                                    placeholder="Localidad (ej. Rioverde)"
                                    value={manualLocalidad}
                                    onChange={e => setManualLocalidad(e.target.value)}
                                    className="flex-1 text-xs border border-border/50 rounded-lg px-3 py-1.5 bg-background focus:outline-none focus:border-primary/50"
                                />
                                <input
                                    type="text"
                                    placeholder="Estado (ej. SLP)"
                                    value={manualEstado}
                                    onChange={e => setManualEstado(e.target.value)}
                                    className="flex-1 text-xs border border-border/50 rounded-lg px-3 py-1.5 bg-background focus:outline-none focus:border-primary/50"
                                />
                                <button
                                    onClick={() => { userLoc.setManual(manualLocalidad, manualEstado); setShowManualInput(false); }}
                                    className="text-xs bg-primary text-primary-foreground px-3 py-1.5 rounded-lg hover:bg-primary/90 transition-all"
                                >
                                    OK
                                </button>
                            </div>
                        )}

                        {/* Localidades Vecinas */}
                        {userLoc.scope === 'localidad' && userLoc.localidad && (
                            <div>
                                <p className="text-xs text-muted-foreground mb-2 font-medium">Incluir localidades vecinas:</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {selectedLocalidades.map(loc => (
                                        <button
                                            key={loc}
                                            onClick={() => toggleLocalidad(loc)}
                                            className="flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/30 font-medium"
                                        >
                                            <Check className="h-2.5 w-2.5" /> {loc} ✕
                                        </button>
                                    ))}
                                    <input
                                        type="text"
                                        placeholder="+ Agregar localidad vecina"
                                        className="text-[10px] border border-dashed border-border/60 rounded-full px-2.5 py-1 bg-background focus:outline-none focus:border-primary/50 min-w-[150px]"
                                        onKeyDown={e => {
                                            if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                                                toggleLocalidad(e.currentTarget.value.trim());
                                                e.currentTarget.value = '';
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                        )}

                        {userLoc.error && <p className="text-xs text-red-500">{userLoc.error}</p>}

                        <button
                            onClick={() => { setShowLocalidadPanel(false); fetchResults(); }}
                            className="w-full py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-all"
                        >
                            Aplicar búsqueda
                        </button>
                    </div>
                )}
            </div>

            {/* Filtros de resultados */}
            <div className={`mb-3 transition-all duration-300 ${showMap ? 'hidden' : ''}`}>
                <div className="flex gap-1.5 pb-1 w-full">
                    {/* Abierto Ahora */}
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

                    {/* Mejor Calificación */}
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
                <div className="animate-in fade-in zoom-in-95 duration-300">
                    <BusinessMap businesses={results} userLocation={null} />
                </div>
            ) : (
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
                                        {/* Location as text link (NUEVO) */}
                                        {(oficio.localidad || oficio.estado) && (
                                            <a
                                                href={`/oficios/${categorySlug}?scope=localidad&localidad=${encodeURIComponent(oficio.localidad || '')}&estado=${encodeURIComponent(oficio.estado || '')}`}
                                                onClick={e => e.stopPropagation()}
                                                className="flex items-center gap-1 text-muted-foreground hover:text-primary hover:underline transition-colors font-medium"
                                            >
                                                <MapPin className="h-3 w-3" />
                                                {[oficio.localidad, oficio.estado].filter(Boolean).join(', ')}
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