"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, Navigation, Map as MapIcon, Link as LinkIcon, ChevronDown, ChevronUp } from "lucide-react";
import dynamic from "next/dynamic";

const LocationPickerMap = dynamic(() => import('@/components/LocationPickerMap'), {
  ssr: false,
  loading: () => <div className="h-[300px] w-full bg-muted animate-pulse flex items-center justify-center rounded-lg">Cargando mapa...</div>
});

interface LocationSectionProps {
    lat: string;
    lng: string;
    direccionText: string;
    googleMapsUrl?: string; // Optional for compatibility
    onLocationChange: (data: { lat?: string; lng?: string; direccionText?: string; googleMapsUrl?: string }) => void;
}

export function LocationSection({ lat, lng, direccionText, googleMapsUrl, onLocationChange }: LocationSectionProps) {
    const [showMapModal, setShowMapModal] = useState(false);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);

    const handleGpsCurrentLocation = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    onLocationChange({
                        lat: position.coords.latitude.toString(),
                        lng: position.coords.longitude.toString()
                    });
                },
                (error) => alert("No se pudo obtener la ubicación.")
            );
        } else {
            alert("Tu navegador no soporta geolocalización.");
        }
    };

    return (
        <div className="space-y-6">
            <div className="space-y-4">
                <h4 className="font-medium flex items-center gap-2 text-lg border-b pb-2">
                    <MapPin className="h-5 w-5 text-primary" /> Ubicación del Negocio
                </h4>

                {/* SECCIÓN 1: FILTRO (GPS) */}
                <div className="bg-secondary/5 p-4 rounded-xl border space-y-3">
                    <div className="flex items-center justify-between">
                         <Label className="text-base font-semibold">1. Ubicación para "Más Cerca" (GPS)</Label>
                         {lat && (
                             <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                                 <Navigation className="h-3 w-3" /> Configurado
                             </span>
                         )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                        Agrega tu ubicacion para que puedas tener mayor alcance
                    </p>
                    
                    <div className="flex flex-col sm:flex-row gap-3">
                        <Button 
                            type="button" 
                            variant={lat ? "outline" : "secondary"} 
                            className="flex-1 gap-2"
                            onClick={handleGpsCurrentLocation}
                        >
                            <Navigation className="h-4 w-4" /> Usar mi ubicación actual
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
                    {lat && (
                         <div className="text-xs text-muted-foreground text-center">
                            Coordenadas: {parseFloat(lat).toFixed(4)}, {parseFloat(lng).toFixed(4)}
                         </div>
                    )}
                </div>

                 {/* SECCIÓN 2: VISIBLE (INFO) - Collapsible */}
                 <div className="bg-secondary/5 rounded-xl border overflow-hidden transition-all">
                    <button 
                        type="button"
                        onClick={() => setIsDetailsOpen(!isDetailsOpen)}
                        className="w-full flex items-center justify-between p-4 hover:bg-secondary/10 transition-colors text-left"
                    >
                        <Label className="text-base font-semibold cursor-pointer">Agrega detalles del lugar (opcional)</Label>
                        {isDetailsOpen ? <ChevronUp className="h-5 w-5 text-muted-foreground" /> : <ChevronDown className="h-5 w-5 text-muted-foreground" />}
                    </button>
                    
                    {isDetailsOpen && (
                        <div className="p-4 pt-0 space-y-4 animate-in slide-in-from-top-2 duration-200">
                            <Tabs defaultValue="text" className="w-full">
                                <TabsList className="grid w-full grid-cols-2 mb-4">
                                    <TabsTrigger value="text">Descripción</TabsTrigger>
                                    <TabsTrigger value="link">Google Maps</TabsTrigger>
                                </TabsList>
                                
                                <TabsContent value="text" className="space-y-3">
                                     <div className="space-y-2">
                                        <Label>Dirección Completa</Label>
                                        <Input 
                                            placeholder="Ej. Av. Reforma 123, Col. Centro, CDMX"
                                            value={direccionText}
                                            onChange={(e) => onLocationChange({ direccionText: e.target.value })}
                                        />
                                        <p className="text-xs text-muted-foreground">Escribe la dirección tal como quieres que aparezca.</p>
                                     </div>
                                </TabsContent>
                                
                                <TabsContent value="link" className="space-y-3">
                                    <div className="space-y-2">
                                        <Label className="flex items-center gap-2">
                                            <LinkIcon className="h-4 w-4" /> Link de Google Maps
                                        </Label>
                                        <Input 
                                            placeholder="https://maps.app.goo.gl/..."
                                            value={googleMapsUrl || ""}
                                            onChange={(e) => onLocationChange({ googleMapsUrl: e.target.value })}
                                        />
                                    </div>
                                </TabsContent>
                            </Tabs>
                        </div>
                    )}
                 </div>
            </div>

            {/* MAP MODAL */}
            {showMapModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 transition-all animate-in fade-in duration-200">
                    <div className="bg-background rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="p-4 border-b flex justify-between items-center bg-muted/20">
                            <h3 className="font-bold text-lg flex items-center gap-2">
                                <MapPin className="text-red-500" /> Seleccionar Ubicación
                            </h3>
                            <Button variant="ghost" size="icon" className="rounded-full hover:bg-red-50 hover:text-red-500" onClick={() => setShowMapModal(false)}>
                                <span className="font-bold text-lg">×</span>
                            </Button>
                        </div>
                        <div className="p-0 flex-1 relative bg-accent/10 min-h-[300px]">
                            <LocationPickerMap 
                                initialLat={lat ? parseFloat(lat) : undefined}
                                initialLng={lng ? parseFloat(lng) : undefined}
                                onLocationSelect={(newLat, newLng) => {
                                    onLocationChange({ lat: newLat.toString(), lng: newLng.toString() });
                                }}
                            />
                            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur px-4 py-2 rounded-full text-xs shadow-lg border pointer-events-none">
                                Arrastra el marcador o haz clic en el mapa
                            </div>
                        </div>
                        <div className="p-4 border-t flex justify-end gap-2 bg-muted/20">
                             <Button variant="outline" onClick={() => setShowMapModal(false)}>Cancelar</Button>
                             <Button onClick={() => setShowMapModal(false)}>Confirmar Ubicación</Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
