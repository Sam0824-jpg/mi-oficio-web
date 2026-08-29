"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Briefcase, Loader2, MapPin, ArrowLeft, Facebook, Instagram, Home, MessageCircle, Plus, AlertTriangle } from "lucide-react";
import dynamic from "next/dynamic";
import { SchedulePicker, Schedule } from "@/components/SchedulePicker";
import Link from "next/link";
import ImageUpload from "@/components/ImageUpload";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ServiceKeywordsEditor, CatalogItem } from "@/components/ServiceKeywordsEditor";
import { SUBSCRIPTION_FEATURES, getUserActivePlan } from "@/lib/permissions";

import { LocationSection } from "@/components/profile/LocationSection";
import { toast } from "@/lib/toast";
import { ConfirmDialog } from "@/components/ConfirmDialog";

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
    // Add userPlan state
    const [userPlan, setUserPlan] = useState<string | null>(null);

    // Gallery upload states
    const [uploadCategory, setUploadCategory] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const [photoToDelete, setPhotoToDelete] = useState<number | null>(null);
    const [deletingPhoto, setDeletingPhoto] = useState(false);

    // Custom Category State
    const [showCustomCategoryModal, setShowCustomCategoryModal] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState("");
    const [newCategoryGroup, setNewCategoryGroup] = useState("");
    const [isCreatingCategory, setIsCreatingCategory] = useState(false);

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
        localidad: "",
        estado: "",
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
        factura: false,
        aceptaVales: false,
        catalog: [] as CatalogItem[],
        showOwnerName: true,
        showContact: true,
        showLocation: true,
        showSchedule: true,
        showSocial: true,
        showGallery: true,
        showCatalog: true,
        reviewsVisible: true,
        fotos: [] as { id: number; url: string; category?: string }[]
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
                    // Filter out 'mi-mercadito'
                    // Filter out 'mi-mercadito'
                    const availableCategories = catData.filter((c: any) => c.slug !== 'mi-mercadito');
                    setCategories(availableCategories);
                    
                    const groups = Array.from(new Set(availableCategories.map((c: any) => c.group).filter(Boolean))) as string[];
                    
                    // Sort groups alphabetically
                    groups.sort((a, b) => a.localeCompare(b));

                    setAvailableGroups(groups);
                }

                // Fetch user info for plan
                const userRes = await fetch("/api/users/me");
                const userData = await userRes.json();
                
                if (userData.user) {
                    setUserPlan(getUserActivePlan(userData.user));
                }

                // Fetch oficio data
                const oficioRes = await fetch(`/api/oficios/${id}`);
                if (oficioRes.ok) {
                    const data = await oficioRes.json();
                    setOficioData({
                        categorySlugs: data.categories?.map((c: any) => c.slug) || [],
                        titulo: data.titulo || "",
                        direccionText: data.direccionText || "",
                        googleMapsUrl: data.googleMapsUrl || "",
                        facebook: data.facebook || "",
                        instagram: data.instagram || "",
                        whatsapp: data.whatsapp || "",
                        telefono: data.telefono || "",
                        descripcion: data.descripcion || "",
                        logo: data.logo || "",
                        lat: data.latitud?.toString() || "",
                        lng: data.longitud?.toString() || "",
                        localidad: data.localidad || "",
                        estado: data.estado || "",
                        schedule: data.horario ? JSON.parse(data.horario) : {
                            mon: { open: "09:00", close: "18:00", active: true },
                            tue: { open: "09:00", close: "18:00", active: true },
                            wed: { open: "09:00", close: "18:00", active: true },
                            thu: { open: "09:00", close: "18:00", active: true },
                            fri: { open: "09:00", close: "18:00", active: true },
                            sat: { open: "10:00", close: "14:00", active: true },
                            sun: { open: "00:00", close: "00:00", active: false }
                        },
                        servicioDomicilio: data.servicioDomicilio || false,
                        paymentMethods: data.paymentMethods || [],
                        factura: data.factura || false,
                        aceptaVales: data.aceptaVales || false,
                        catalog: data.catalog || [],
                        showOwnerName: data.showOwnerName ?? true,
                        showContact: data.showContact ?? true,
                        showLocation: data.showLocation ?? true,
                        showSchedule: data.showSchedule ?? true,
                        showSocial: data.showSocial ?? true,
                        showGallery: data.showGallery ?? true,
                        showCatalog: data.showCatalog ?? true,
                        reviewsVisible: data.reviewsVisible ?? true,
                        fotos: data.fotos || []
                    });
                } else {
                    const err = await oficioRes.json();
                    if (oficioRes.status === 404) {
                        toast.error("Perfil no encontrado o no tienes permiso");
                        router.push("/profile");
                    } else {
                         console.error(err);
                         toast.error("Error al cargar perfil");
                    }
                }
            } catch (error) {
                console.error(error);
                toast.error("Error al cargar los datos");
                router.push("/profile");
            } finally {
                setIsLoading(false);
            }
        };

        if (status === "authenticated") {
            fetchData();
        }
    }, [status, router, id]);

    const groupCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        categories.forEach((c: any) => {
            if (c.group) {
                counts[c.group] = (counts[c.group] || 0) + 1;
            }
        });
        return counts;
    }, [categories]);

    const filteredCategories = categories.filter(cat => 
        normalizeText(cat.name).includes(normalizeText(searchQuery))
    );

    const filteredGroups = Array.from(new Set(filteredCategories.map(c => c.group).filter(Boolean))) as string[];
    // Sort groups by popularity
    filteredGroups.sort((a, b) => {
        const countA = groupCounts[a] || 0;
        const countB = groupCounts[b] || 0;
        // console.log(`Group: ${a} (${countA}) vs ${b} (${countB})`);
        return countB - countA;
    });

    const handleCreateCategory = async () => {
        if (!newCategoryName.trim() || !newCategoryGroup) {
            toast.error("Por favor ingresa el nombre y selecciona un grupo.");
            return;
        }

        setIsCreatingCategory(true);
        try {
            const res = await fetch("/api/categories", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: newCategoryName, group: newCategoryGroup })
            });

            if (res.ok) {
                const newCat: Category = await res.json();
                
                // Add to local state
                setCategories(prev => [...prev, newCat]);
                
                // Select it
                setOficioData(prev => {
                    const current = prev.categorySlugs;
                    if (!current.includes(newCat.slug)) {
                         // Check limit
                         if (current.length >= maxCategories) {
                             toast.error(`Categoría creada, pero no seleccionada porque el límite es ${maxCategories} para tu plan.`);
                             return prev;
                         }
                         return { ...prev, categorySlugs: [...current, newCat.slug] };
                    }
                    return prev;
                });

                // Reset and close
                setNewCategoryName("");
                setNewCategoryGroup("");
                setShowCustomCategoryModal(false);
                toast("¡Categoría creada exitosamente!");
            } else {
                const data = await res.json();
                toast.error(data.error || "Error al crear categoría");
            }
        } catch (error) {
            console.error(error);
            toast.error("Error de conexión");
        } finally {
            setIsCreatingCategory(false);
        }
    };

    const handleUploadGallery = async (url: string | string[]) => {
        const incomingUrls = Array.isArray(url) ? url : [url];
        const newUrls = incomingUrls.filter(u => u && !oficioData.fotos.some(f => f.url === u));

        if (newUrls.length === 0) return;

        setIsUploading(true);
        try {
            const savePromises = newUrls.map(u => 
                fetch("/api/oficios/gallery", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ url: u, oficioId: id, category: uploadCategory }) 
                }).then(async res => {
                    if (!res.ok) throw new Error("Error saving photo");
                    return res.json();
                })
            );

            const results = await Promise.allSettled(savePromises);
            const successfulPhotos = results
                .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
                .map(r => r.value);

            if (successfulPhotos.length > 0) {
                setOficioData(prev => ({ ...prev, fotos: [...prev.fotos, ...successfulPhotos] }));
            }
            
            if (results.some(r => r.status === 'rejected')) {
                toast.error("Algunas imágenes no se pudieron guardar en la galería.");
            }
        } catch (error) {
            console.error(error);
            toast.error("Error al procesar las imágenes");
        } finally {
            setIsUploading(false);
        }
    };

    const handleDeleteGalleryPhoto = async (photoId: number) => {
        setDeletingPhoto(true);
        try {
            const res = await fetch(`/api/oficios/gallery?id=${photoId}`, { method: "DELETE" });
            if (res.ok) {
                setOficioData(prev => ({ ...prev, fotos: prev.fotos.filter(p => p.id !== photoId) }));
                setPhotoToDelete(null);
            } else {
                toast.error("Error al eliminar la foto");
            }
        } catch (error) {
            console.error(error);
            toast.error("Error de conexión");
        } finally {
            setDeletingPhoto(false);
        }
    };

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
                toast.error(data.error || "Error al actualizar el perfil");
            }
        } catch (error) {
            console.error(error);
            toast.error("Error de conexión");
        } finally {
            setIsSaving(false);
        }
    };

    // Get feature plan with defaults
    const featurePlan = userPlan ? SUBSCRIPTION_FEATURES[userPlan as keyof typeof SUBSCRIPTION_FEATURES] : SUBSCRIPTION_FEATURES['PROFESSIONAL_FREE'];
    const maxCategories = featurePlan.maxCategories || 3;

    const toggleCategory = (slug: string) => {
        setOficioData(prev => {
            const current = prev.categorySlugs;
            if (current.includes(slug)) {
                return { ...prev, categorySlugs: current.filter(s => s !== slug) };
            } else {
                if (current.length >= maxCategories) {
                    toast.error(`Máximo ${maxCategories} categorías`);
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
            <Button variant="ghost" className="mb-4" onClick={() => router.push('/profile')}>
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

                        {/* Categorías - Hidden for Mi Mercadito */}
                        {(!userPlan?.includes("MERCADITO")) && (
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Categorías ({maxCategories >= 999 ? "Ilimitadas" : `Máx ${maxCategories}`})
                            </label>
                            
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

                            {/* Custom Category Button */}
                            <Button
                                type="button"
                                onClick={() => setShowCustomCategoryModal(true)}
                                variant="link"
                                size="sm"
                                className="flex items-center gap-1 text-primary hover:underline mt-2"
                            >
                                <Plus className="h-4 w-4" /> ¿No encuentras tu servicio? Agrégalo
                            </Button>
                        </div>
                        )}

                        {/* Datos Básicos */}
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Nombre del Negocio / Título</label>
                                <Input 
                                    placeholder="Ej. Plomería Express"
                                    value={oficioData.titulo}
                                    onChange={e => setOficioData({...oficioData, titulo: e.target.value})}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Teléfono de Contacto</label>
                                <Input 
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

                        {/* Servicios / Productos (Solo Planes de Pago: Profesional y Mercadito) */}
                        {((userPlan === 'PROFESSIONAL_BASIC' || userPlan === 'PROFESSIONAL_PREMIUM' || userPlan === 'MERCADITO_PLUS' || userPlan === 'MERCADITO_FREE')) && (
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">
                                    Servicios / Productos Destacados (Máx {featurePlan?.maxProducts || 5})
                                </Label>
                                <p className="text-xs text-muted-foreground mb-2">
                                    Agrega palabras clave de tus servicios principales.
                                </p>
                                <ServiceKeywordsEditor 
                                    initialKeywords={oficioData.catalog as CatalogItem[]}
                                    onUpdate={(items) => setOficioData(prev => ({ ...prev, catalog: items }))}
                                    mode="controlled"
                                    maxItems={featurePlan?.maxProducts || 5}
                                />
                            </div>
                        )}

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
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" fill="currentColor" className="h-4 w-4 text-green-600">
                                      <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.5 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
                                    </svg> WhatsApp (Opcional)
                                </label>
                                <Input 
                                    placeholder="https://wa.me/521..."
                                    value={oficioData.whatsapp}
                                    onChange={e => setOficioData({...oficioData, whatsapp: e.target.value})}
                                />
                                <p className="text-xs text-muted-foreground">Ingresa el enlace directo a tu WhatsApp.</p>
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

                        {/* Información Financiera */}
                        <div className="space-y-4 border p-4 rounded-lg bg-secondary/10">
                            <Label className="text-sm font-medium">Información Financiera</Label>
                            
                            <div className="flex flex-col gap-4">
                                <div className="space-y-0">
                                    <Label className="text-xs text-muted-foreground block mb-2 font-bold px-1 uppercase tracking-wider">Métodos de Pago</Label>
                                    <div className="flex flex-col">
                                        {['Efectivo', 'Transferencia Bancaria', 'Tarjeta de Crédito/Débito', 'Cheque'].map(method => (
                                            <div key={method} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
                                                <Label htmlFor={`pay-${method}`} className="text-sm font-medium cursor-pointer text-foreground flex-1">{method}</Label>
                                                <Switch 
                                                    id={`pay-${method}`}
                                                    checked={oficioData.paymentMethods.includes(method)}
                                                    onCheckedChange={() => togglePaymentMethod(method)}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex items-center justify-between border-t pt-4">
                                    <div className="space-y-0.5">
                                        <Label htmlFor="factura" className="text-sm font-medium cursor-pointer">¿Emites Factura?</Label>
                                        <p className="text-xs text-muted-foreground">Indica si tu negocio emite facturas.</p>
                                    </div>
                                    <Switch 
                                        id="factura"
                                        checked={oficioData.factura}
                                        onCheckedChange={(checked: boolean) => setOficioData(prev => ({ ...prev, factura: checked }))}
                                    />
                                </div>

                                <div className="flex items-center justify-between border-t pt-4">
                                    <div className="space-y-0.5">
                                        <Label htmlFor="aceptaVales" className="text-sm font-medium cursor-pointer">¿Aceptas vales de despensa?</Label>
                                        <p className="text-xs text-muted-foreground">Indica si aceptas vales de despensa como método de pago.</p>
                                    </div>
                                    <Switch 
                                        id="aceptaVales"
                                        checked={oficioData.aceptaVales}
                                        onCheckedChange={(checked: boolean) => setOficioData(prev => ({ ...prev, aceptaVales: checked }))}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Modal Custom Category */}
                        {showCustomCategoryModal && (
                            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                                <div className="bg-background rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
                                    <h3 className="font-bold text-lg">Agregar Nuevo Servicio</h3>
                                    
                                    <div className="bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 p-3 rounded-lg flex gap-3 text-sm border border-yellow-500/20">
                                        <AlertTriangle className="h-5 w-5 shrink-0" />
                                        <p>
                                            <strong>Importante:</strong> Investiga bien antes de agregar una categoría. Si no es correcta o ya existe una similar, será eliminada o sustituida por la que corresponda.
                                        </p>
                                    </div>

                                    <p className="text-sm text-muted-foreground">
                                        ¿No encuentras tu oficio? Agrégalo y ayúdanos a crecer.
                                    </p>
                                    
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Nombre del Servicio</label>
                                        <Input 
                                            placeholder="Ej. Paseador de Perros" 
                                            value={newCategoryName}
                                            onChange={(e) => setNewCategoryName(e.target.value)}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Categoría Principal (Grupo)</label>
                                        <select 
                                            className="w-full p-2 border rounded-md bg-background"
                                            value={newCategoryGroup}
                                            onChange={(e) => setNewCategoryGroup(e.target.value)}
                                        >
                                            <option value="">Selecciona un grupo...</option>
                                            {availableGroups.map(g => (
                                                <option key={g} value={g}>{g}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="flex justify-end gap-2 pt-2">
                                        <Button variant="outline" onClick={() => setShowCustomCategoryModal(false)}>Cancelar</Button>
                                        <Button onClick={handleCreateCategory} disabled={isCreatingCategory}>
                                            {isCreatingCategory ? <Loader2 className="animate-spin" /> : "Agregar"}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Ubicación (New Component) */}
                        <div className="space-y-3 border-t pt-4">
                            <LocationSection 
                                lat={oficioData.lat} 
                                lng={oficioData.lng}
                                localidad={oficioData.localidad}
                                estado={oficioData.estado}
                                direccionText={oficioData.direccionText}
                                googleMapsUrl={oficioData.googleMapsUrl}
                                onLocationChange={(data) => setOficioData(prev => ({ ...prev, ...data }))}
                            />
                        </div>

                        {/* Galería de Trabajos */}
                        <div className="space-y-4 border-t pt-4">
                            <h3 className="text-lg font-semibold flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-image h-5 w-5 text-primary"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg> 
                                Galería de Trabajos
                            </h3>
                            <div className="flex flex-col md:flex-row gap-6 items-start bg-secondary/10 p-6 rounded-2xl border border-border/50">
                                <div className="w-full md:w-1/3 space-y-4">
                                    <label className="text-sm font-medium flex items-center gap-2">
                                        <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">1</div>
                                        Elige la categoría
                                    </label>
                                    <select 
                                        className="w-full h-10 rounded-lg px-3 bg-background border border-border/50 focus:ring-1 focus:ring-primary text-sm"
                                        value={uploadCategory} 
                                        onChange={(e) => setUploadCategory(e.target.value)}
                                    >
                                        <option value="">Selecciona una opción...</option>
                                        <option value="WORK">📸 Trabajos Realizados</option>
                                        <option value="MENU">ℹ️ Información</option>
                                        <option value="CERTIFICATION">🎓 Certificaciones</option>
                                    </select>
                                    <p className="text-xs text-muted-foreground pl-8">
                                        Selecciona correctamente para que aparezca en la pestaña adecuada de tu perfil.
                                    </p>
                                </div>
                                
                                <div className="hidden md:block w-px bg-border/50 self-stretch my-2"></div>
                                
                                <div className="w-full md:flex-1 space-y-4">
                                    <label className="text-sm font-medium flex items-center gap-2">
                                        <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">2</div>
                                        Sube tu imagen
                                    </label>
                                    
                                    {uploadCategory ? (
                                        <div className="animate-in fade-in duration-300">
                                            <ImageUpload 
                                                value={(oficioData.fotos || [])
                                                    .filter(f => (f.category || "WORK") === uploadCategory)
                                                    .map(f => f.url)
                                                } 
                                                onChange={handleUploadGallery} 
                                                onRemove={(url) => {
                                                    const photo = oficioData.fotos.find(f => f.url === url);
                                                    if (photo) setPhotoToDelete(photo.id);
                                                }}
                                                maxFiles={featurePlan.galleryLimit || 10}
                                                onLimitReached={() => {
                                                    toast.error("Has alcanzado el límite de imágenes de tu plan. Mejora tu plan para subir más.");
                                                }}
                                            />
                                            {isUploading && <p className="text-xs text-primary mt-2 flex items-center"><Loader2 className="h-3 w-3 animate-spin mr-1"/> Subiendo...</p>}
                                        </div>
                                    ) : (
                                        <div className="h-32 rounded-xl flex flex-col items-center justify-center text-center p-4 bg-background/50 border border-dashed border-border/40 text-muted-foreground">
                                            <p className="text-sm font-medium">Esperando selección...</p>
                                            <p className="text-xs mt-1">Elige una categoría a la izquierda para habilitar la subida.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Configuración de Visibilidad */}
                        <div className="space-y-4 pt-2">
                             <h4 className="font-medium text-sm">Configuración de Visibilidad</h4>
                             <div className="flex flex-col gap-4">
                                {[
                                    { id: 'showOwnerName', label: "Mostrar 'Gestionado por'", desc: "Muestra tu nombre personal en el perfil público." },
                                    { id: 'showContact', label: 'Mostrar Teléfono', desc: 'Permitir que los clientes vean tu número de contacto.' },
                                    { id: 'showLocation', label: 'Mostrar Ubicación', desc: 'Mostrar tu dirección exacta en el mapa.' },
                                    { id: 'showSchedule', label: 'Mostrar Horarios', desc: 'Mostrar tus días y horas de atención.' },
                                    { id: 'showSocial', label: 'Mostrar Redes Sociales', desc: 'Enlaces a tu Facebook e Instagram.' },
                                    { id: 'showGallery', label: 'Mostrar Galería', desc: 'Tus fotos de trabajos realizados.' },
                                    { id: 'showCatalog', label: 'Mostrar Servicios/Productos', desc: 'Permitir que los clientes vean tu lista de servicios en tu perfil.' },
                                    { id: 'reviewsVisible', label: 'Mostrar Reseñas', desc: 'Si desactivas esto, nadie podrá ver tus calificaciones ni comentarios.' }
                                ].map((item) => (
                                    <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg bg-secondary/10">
                                        <div className="space-y-0.5">
                                            <Label htmlFor={item.id} className="text-base font-medium cursor-pointer">{item.label}</Label>
                                            <p className="text-sm text-muted-foreground">{item.desc}</p>
                                        </div>
                                        <Switch 
                                            id={item.id}
                                            // @ts-ignore
                                            checked={oficioData[item.id]}
                                            onCheckedChange={(checked) => setOficioData(prev => ({ ...prev, [item.id]: checked }))}
                                        />
                                    </div>
                                ))}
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

            <ConfirmDialog
                open={photoToDelete !== null}
                onOpenChange={(open) => { if (!open) setPhotoToDelete(null); }}
                title="¿Eliminar esta foto?"
                description="Se quitará de la galería de este perfil. Esta acción no se puede deshacer."
                confirmLabel="Eliminar foto"
                loading={deletingPhoto}
                onConfirm={() => { if (photoToDelete !== null) void handleDeleteGalleryPhoto(photoToDelete); }}
            />
        </div>
    );
}
