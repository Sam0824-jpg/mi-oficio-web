"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MapPin, Navigation, Map as MapIcon, Link as LinkIcon, ChevronDown, Loader2, CheckCircle2 } from "lucide-react";
import dynamic from "next/dynamic";

const LocationPickerMap = dynamic(() => import('@/components/LocationPickerMap'), {
  ssr: false,
  loading: () => <div className="h-[300px] w-full bg-muted animate-pulse flex items-center justify-center rounded-lg text-sm text-muted-foreground">Cargando mapa...</div>
});

interface LocationSectionProps {
    lat: string;
    lng: string;
    direccionText: string;
    googleMapsUrl?: string;
    localidad?: string | null;
    estado?: string | null;
    onLocationChange: (data: { lat?: string; lng?: string; direccionText?: string; googleMapsUrl?: string }) => void;
}

export function LocationSection({ lat, lng, direccionText, googleMapsUrl, localidad, estado, onLocationChange }: LocationSectionProps) {
    const [showMapModal, setShowMapModal] = useState(false);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [gpsLoading, setGpsLoading] = useState(false);
    const [gpsError, setGpsError] = useState<string | null>(null);

    const handleGpsCurrentLocation = () => {
        if (!navigator.geolocation) {
            setGpsError("Tu navegador no soporta geolocalización.");
            return;
        }
        setGpsLoading(true);
        setGpsError(null);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                onLocationChange({
                    lat: position.coords.latitude.toString(),
                    lng: position.coords.longitude.toString()
                });
                setGpsLoading(false);
            },
            () => {
                setGpsError("No se pudo obtener la ubicación. Verifica los permisos del navegador.");
                setGpsLoading(false);
            },
            { timeout: 10000 }
        );
    };

    const hasLocation = !!(lat && lng);
    const locationLabel = localidad && estado
        ? `${localidad}, ${estado}`
        : localidad || estado || (hasLocation ? `${parseFloat(lat).toFixed(4)}, ${parseFloat(lng).toFixed(4)}` : null);

    return (
        <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2 text-lg border-b pb-2">
                <MapPin className="h-5 w-5 text-primary" /> Ubicación del Negocio
            </h4>

            {/* SECCIÓN 1: GPS / Mapa */}
            <div className="bg-secondary/5 p-4 rounded-xl border space-y-3">
                <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold text-foreground">Agrega tu ubicación</Label>
                    {hasLocation && (
                        <span className="text-xs bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Configurado
                        </span>
                    )}
                </div>

                <p className="text-xs text-muted-foreground">
                    Agrega tu ubicación para que puedas tener mayor alcance
                </p>

                {/* Ubicación detectada */}
                {locationLabel && (
                    <div className="flex items-center gap-2 text-sm font-medium text-primary bg-primary/5 border border-primary/20 rounded-lg px-3 py-2">
                        <MapPin className="h-4 w-4 shrink-0" />
                        <span className="truncate">{locationLabel}</span>
                    </div>
                )}

                {/* Botones */}
                <div className="flex flex-col sm:flex-row gap-2">
                    <Button
                        type="button"
                        variant={hasLocation ? "outline" : "default"}
                        className="flex-1 gap-2"
                        onClick={handleGpsCurrentLocation}
                        disabled={gpsLoading}
                    >
                        {gpsLoading
                            ? <><Loader2 className="h-4 w-4 animate-spin" /> Detectando...</>
                            : <><Navigation className="h-4 w-4" /> Usar mi ubicación actual</>
                        }
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        className="flex-1 gap-2"
                        onClick={() => setShowMapModal(true)}
                    >
                        <MapIcon className="h-4 w-4" /> Seleccionar en el Mapa
                    </Button>
                </div>

                {gpsError && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                        <span>⚠</span> {gpsError}
                    </p>
                )}
            </div>

            {/* SECCIÓN 2: Detalles opcionales (collapsible) */}
            <div className="rounded-xl border overflow-hidden">
                <button
                    type="button"
                    onClick={() => setIsDetailsOpen(!isDetailsOpen)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-secondary/5 hover:bg-secondary/10 transition-colors text-left"
                >
                    <span className="text-sm font-semibold">Agrega detalles del lugar <span className="font-normal text-muted-foreground">(opcional)</span></span>
                    <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${isDetailsOpen ? 'rotate-180' : ''}`} />
                </button>

                <div className={`grid transition-all duration-200 ${isDetailsOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                    <div className="overflow-hidden">
                        <div className="px-4 pb-4 pt-3 space-y-4">
                            <div className="space-y-2">
                                <Label className="flex items-center gap-2 text-sm">
                                    <MapPin className="h-3.5 w-3.5" /> Dirección
                                </Label>
                                <Input
                                    placeholder="Calle, número, colonia..."
                                    value={direccionText || ""}
                                    onChange={(e) => onLocationChange({ direccionText: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="flex items-center gap-2 text-sm">
                                    <LinkIcon className="h-3.5 w-3.5" /> Google Maps
                                </Label>
                                <Input
                                    placeholder="https://maps.app.goo.gl/..."
                                    value={googleMapsUrl || ""}
                                    onChange={(e) => onLocationChange({ googleMapsUrl: e.target.value })}
                                />
                                <p className="text-xs text-muted-foreground">
                                    Pega el link de tu negocio en Google Maps para que los clientes puedan llegar fácilmente.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* MAP MODAL */}
            {showMapModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-in fade-in duration-200">
                    <div className="bg-background rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="px-5 py-4 border-b flex justify-between items-center">
                            <h3 className="font-bold text-base flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-primary" /> Seleccionar Ubicación
                            </h3>
                            <Button variant="ghost" size="icon" className="rounded-full h-8 w-8" onClick={() => setShowMapModal(false)}>
                                <span className="text-lg leading-none">×</span>
                            </Button>
                        </div>
                        <div className="flex-1 relative min-h-[300px]">
                            <LocationPickerMap
                                initialLat={lat ? parseFloat(lat) : undefined}
                                initialLng={lng ? parseFloat(lng) : undefined}
                                onLocationSelect={(newLat, newLng) => {
                                    onLocationChange({ lat: newLat.toString(), lng: newLng.toString() });
                                }}
                            />
                            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/90 dark:bg-black/70 backdrop-blur px-4 py-2 rounded-full text-xs shadow-lg border pointer-events-none whitespace-nowrap">
                                Arrastra el marcador o haz clic en el mapa
                            </div>
                        </div>
                        <div className="px-5 py-4 border-t flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setShowMapModal(false)}>Cancelar</Button>
                            <Button onClick={() => setShowMapModal(false)}>Confirmar Ubicación</Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
