"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Briefcase, Loader2, MapPin, ArrowLeft, Facebook, Instagram, Home, MessageCircle } from "lucide-react";
import dynamic from "next/dynamic";
import { SchedulePicker, Schedule } from "@/components/SchedulePicker";
import Link from "next/link";
import ImageUpload from "@/components/ImageUpload";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ServiceKeywordsEditor, CatalogItem } from "@/components/ServiceKeywordsEditor";

import { LocationSection } from "@/components/profile/LocationSection";

interface Category {
  id: number;
  name: string;
  slug: string;
  group?: string;
}

export default function EditProfilePage() {
    const router = useRouter();
    const params = useParams();
    const id = Array.isArray(params.id) ? params.id[0] : params.id;
    
    const { data: session, status } = useSession();
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [categories, setCategories] = useState<Category[]>([]);
    const [availableGroups, setAvailableGroups] = useState<string[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [showMapModal, setShowMapModal] = useState(false);

    const [oficioData, setOficioData] = useState({
        categorySlugs: [] as string[],
        titulo: "",
        direccionText: "",
        googleMapsUrl: "", // NEW FIELD
        facebook: "",
        instagram: "",
        whatsapp: "",
        telefono: "",
        descripcion: "",
        logo: "",
        lat: "",
        lng: "",
        schedule: {
            mon: { open: "09:00", close: "18:00", active: true },
            tue: { open: "09:00", close: "18:00", active: true },
            wed: { open: "09:00", close: "18:00", active: true },
            thu: { open: "09:00", close: "18:00", active: true },
            fri: { open: "09:00", close: "18:00", active: true },
            sat: { open: "10:00", close: "14:00", active: true },
            sun: { open: "00:00", close: "00:00", active: false }
        },
        servicioDomicilio: false,
        paymentMethods: [] as string[],
        catalog: [] as CatalogItem[],
        showOwnerName: true
    });

    // Helper for normalizing text (remove accents, lowercase)
    const normalizeText = (text: string) => {
        return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    };

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
            return;
        }

        if (!id) return;

        const fetchData = async () => {
            try {
                // Fetch categories
                const catRes = await fetch("/api/categories");
                const catData = await catRes.json();
                if (Array.isArray(catData)) {
                    setCategories(catData);
                    const groups = Array.from(new Set(catData.map((c: Category) => c.group).filter(Boolean))) as string[];
                    setAvailableGroups(groups.sort());
                }

                // Fetch oficio data
                const oficioRes = await fetch(`/api/oficios/${id}`);
                if (!oficioRes.ok) {
                    throw new Error("Error al cargar el servicio");
                }
                const oficio = await oficioRes.json();

                // Parse schedule if string
                let parsedSchedule = oficio.schedule;
                if (typeof oficio.schedule === 'string') {
                    try {
                        parsedSchedule = JSON.parse(oficio.schedule);
                    } catch (e) {
                        console.error("Error parsing schedule", e);
                    }
                }

                setOficioData({
                    categorySlugs: oficio.categories?.map((c: Category) => c.slug) || [],
                    titulo: oficio.titulo || "",
                    direccionText: oficio.direccionText || "",
                    googleMapsUrl: oficio.googleMapsUrl || "",
                    facebook: oficio.facebook || "",
                    instagram: oficio.instagram || "",
                    whatsapp: oficio.whatsapp || "",
                    telefono: oficio.telefono || "",
                    descripcion: oficio.descripcion || "",
                    logo: oficio.logo || "",
                    lat: oficio.latitud?.toString() || "",
                    lng: oficio.longitud?.toString() || "",
                    schedule: parsedSchedule || {
                        mon: { open: "09:00", close: "18:00", active: true },
                        tue: { open: "09:00", close: "18:00", active: true },
                        wed: { open: "09:00", close: "18:00", active: true },
                        thu: { open: "09:00", close: "18:00", active: true },
                        fri: { open: "09:00", close: "18:00", active: true },
                        sat: { open: "10:00", close: "14:00", active: true },
                        sun: { open: "00:00", close: "00:00", active: false }
                    },
                    servicioDomicilio: oficio.servicioDomicilio || false,
                    paymentMethods: oficio.paymentMethods || [],
                    catalog: oficio.catalog || [],
                    showOwnerName: oficio.showOwnerName ?? true
                });

            } catch (error) {
                console.error(error);
                alert("Error al cargar los datos");
                router.push("/profile");
            } finally {
                setIsLoading(false);
            }
        };

        if (status === "authenticated") {
            fetchData();
        }
    }, [status, router, id]);

    // Filter categories logic
    const filteredCategories = categories.filter(cat => 
        normalizeText(cat.name).includes(normalizeText(searchQuery))
    );

    const filteredGroups = Array.from(new Set(filteredCategories.map(c => c.group).filter(Boolean))) as string[];
    filteredGroups.sort();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        try {
            const res = await fetch(`/api/oficios/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(oficioData)
            });

            if (res.ok) {
                router.push("/profile");
                router.refresh();
            } else {
                const data = await res.json();
                alert(data.error || "Error al actualizar el perfil");
            }
        } catch (error) {
            console.error(error);
            alert("Error de conexión");
        } finally {
            setIsSaving(false);
        }
    };

    const toggleCategory = (slug: string) => {
        setOficioData(prev => {
            const current = prev.categorySlugs;
            if (current.includes(slug)) {
                return { ...prev, categorySlugs: current.filter(s => s !== slug) };
            } else {
                if (current.length >= 3) {
                    alert("Máximo 3 categorías");
                    return prev;
                }
                return { ...prev, categorySlugs: [...current, slug] };
            }
        });
    };

    const togglePaymentMethod = (method: string) => {
        setOficioData(prev => {
            const current = prev.paymentMethods;
            if (current.includes(method)) {
                return { ...prev, paymentMethods: current.filter(m => m !== method) };
            } else {
                return { ...prev, paymentMethods: [...current, method] };
            }
        });
    };

    if (status === "loading" || isLoading) return <div className="flex justify-center items-center h-screen"><Loader2 className="animate-spin" /></div>;

    return (
        <div className="container mx-auto p-4 md:p-8 max-w-3xl">
            <Button variant="ghost" className="mb-4" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Volver
            </Button>
            
            <Card className="rounded-3xl shadow-lg border-muted/60">
                <CardHeader>
                    <CardTitle className="text-2xl flex items-center gap-2">
                        <Briefcase className="h-6 w-6 text-primary" /> Editar Perfil Profesional
                    </CardTitle>
                    <CardDescription>
                        Actualiza los datos de tu negocio.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Logo Upload */}
                        <div className="flex flex-col items-center space-y-4 mb-6">
                            <Label className="text-base font-medium">Logo del Negocio</Label>
                            <div className="flex justify-center">
                                <ImageUpload 
                                    value={oficioData.logo}
                                    onChange={(url) => setOficioData(prev => ({ ...prev, logo: url as string }))}
                                    onRemove={() => setOficioData(prev => ({ ...prev, logo: "" }))}
                                    className="w-32 h-32"
                                />
                            </div>
                        </div>

                        {/* Categorías */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Categorías (Máx 3)</label>
                            
                            {/* Search Input */}
                            <Input 
                                placeholder="Buscar categoría..." 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="mb-2"
                            />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-60 overflow-y-auto p-2 border rounded-lg">
                                {filteredGroups.map(group => (
                                    <div key={group}>
                                        <h5 className="font-bold text-xs text-muted-foreground mb-1 uppercase">{group}</h5>
                                        <div className="space-y-1">
                                            {filteredCategories.filter(c => c.group === group).map(cat => (
                                                <div key={cat.id} className="flex items-center space-x-2">
                                                    <input 
                                                        type="checkbox" 
                                                        checked={oficioData.categorySlugs.includes(cat.slug)}
                                                        onChange={() => toggleCategory(cat.slug)}
                                                        className="rounded border-gray-300 text-primary focus:ring-primary"
                                                    />
                                                    <span className="text-sm">{cat.name}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Datos Básicos */}
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Nombre del Negocio / Título</label>
                                <Input 
                                    required 
                                    placeholder="Ej. Plomería Express"
                                    value={oficioData.titulo}
                                    onChange={e => setOficioData({...oficioData, titulo: e.target.value})}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Teléfono de Contacto</label>
                                <Input 
                                    required 
                                    placeholder="Ej. 55 1234 5678"
                                    value={oficioData.telefono}
                                    onChange={e => setOficioData({...oficioData, telefono: e.target.value})}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Descripción</label>
                            <Input 
                                placeholder="Describe tus servicios..."
                                value={oficioData.descripcion}
                                onChange={e => setOficioData({...oficioData, descripcion: e.target.value})}
                            />
                        </div>

                        {/* Redes Sociales */}
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <label className="text-sm font-medium flex items-center gap-2">
                                    <Facebook className="h-4 w-4 text-blue-600" /> Facebook (Opcional)
                                </label>
                                <Input 
                                    placeholder="https://facebook.com/tu-pagina"
                                    value={oficioData.facebook}
                                    onChange={e => setOficioData({...oficioData, facebook: e.target.value})}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium flex items-center gap-2">
                                    <Instagram className="h-4 w-4 text-pink-600" /> Instagram (Opcional)
                                </label>
                                <Input 
                                    placeholder="https://instagram.com/tu-usuario"
                                    value={oficioData.instagram}
                                    onChange={e => setOficioData({...oficioData, instagram: e.target.value})}
                                />
                            </div>
                            <div className="space-y-2 col-span-2">
                                <label className="text-sm font-medium flex items-center gap-2">
                                    <MessageCircle className="h-4 w-4 text-green-600" /> WhatsApp (Opcional)
                                </label>
                                <Input 
                                    placeholder="Ej. https://wa.me/5215512345678 o 5512345678"
                                    value={oficioData.whatsapp}
                                    onChange={e => setOficioData({...oficioData, whatsapp: e.target.value})}
                                />
                                <p className="text-xs text-muted-foreground">Te recomendamos usar el formato de enlace corto (wa.me) o solo el número.</p>
                            </div>
                        </div>

                        {/* Servicio a Domicilio */}
                        <div className="flex items-center space-x-2 border p-4 rounded-lg bg-secondary/10">
                            <Switch 
                                id="servicio-domicilio"
                                checked={oficioData.servicioDomicilio}
                                onCheckedChange={(checked: boolean) => setOficioData(prev => ({ ...prev, servicioDomicilio: checked }))}
                            />
                            <Label htmlFor="servicio-domicilio" className="flex items-center gap-2 cursor-pointer">
                                <Home className="h-4 w-4" /> Ofrezco Servicio a Domicilio
                            </Label>
                        </div>

                        {/* Métodos de Pago */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Métodos de Pago Aceptados</label>
                            <div className="flex gap-4 flex-wrap">
                                {['Efectivo', 'Tarjeta', 'Transferencia'].map(method => (
                                    <div key={method} className="flex items-center space-x-2">
                                        <input 
                                            type="checkbox"
                                            checked={oficioData.paymentMethods.includes(method)}
                                            onChange={() => togglePaymentMethod(method)}
                                            className="rounded border-gray-300 text-primary focus:ring-primary"
                                        />
                                        <span className="text-sm">{method}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                         {/* Ubicación (New Component) */}
                        <div className="space-y-3 border-t pt-4">
                            <LocationSection 
                                lat={oficioData.lat} 
                                lng={oficioData.lng} 
                                direccionText={oficioData.direccionText}
                                googleMapsUrl={oficioData.googleMapsUrl}
                                onLocationChange={(data) => setOficioData(prev => ({ ...prev, ...data }))}
                            />
                        </div>

                        {/* Configuración de Visibilidad */}
                        <div className="space-y-3 pt-2">
                             <h4 className="font-medium text-sm">Configuración de Visibilidad</h4>
                             <div className="flex items-center justify-between p-4 border rounded-lg bg-secondary/10">
                                <Label htmlFor="show-owner" className="cursor-pointer">
                                    <span className="block font-medium">Mostrar 'Gestionado por'</span>
                                    <span className="block text-xs text-muted-foreground">Muestra tu nombre personal en el perfil público.</span>
                                </Label>
                                <Switch 
                                    id="show-owner"
                                    checked={oficioData.showOwnerName}
                                    onCheckedChange={(checked) => setOficioData(prev => ({ ...prev, showOwnerName: checked }))}
                                />
                             </div>
                        </div>

                        {/* Horario */}
                        <div className="pt-2">
                            <label className="text-sm font-medium mb-2 block">Horario de Atención</label>
                            <SchedulePicker 
                                value={oficioData.schedule as unknown as Schedule}
                                onChange={(newSchedule) => setOficioData(prev => ({ ...prev, schedule: newSchedule }))}
                            />
                        </div>

                        <Button type="submit" className="w-full" disabled={isSaving}>
                            {isSaving ? <Loader2 className="animate-spin mr-2" /> : null}
                            Guardar Cambios
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
