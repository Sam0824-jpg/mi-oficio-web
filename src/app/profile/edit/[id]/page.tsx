"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Briefcase, Loader2, ArrowLeft } from "lucide-react";
import dynamic from "next/dynamic";
import { SchedulePicker, Schedule } from "@/components/SchedulePicker";
import Link from "next/link";
import ImageUpload from "@/components/ImageUpload";
import { Label } from "@/components/ui/label";
import { ServiceKeywordsEditor, CatalogItem } from "@/components/ServiceKeywordsEditor";
import { SUBSCRIPTION_FEATURES, getUserActivePlan } from "@/lib/permissions";

import { LocationSection } from "@/components/profile/LocationSection";
import { CategoryPicker } from "@/components/profile/CategoryPicker";
import { CustomCategoryModal } from "@/components/profile/CustomCategoryModal";
import { SocialLinksFields } from "@/components/profile/SocialLinksFields";
import { DeliveryAndPaymentsFields } from "@/components/profile/DeliveryAndPaymentsFields";
import { VisibilitySettings } from "@/components/profile/VisibilitySettings";
import type { ProfileCategory as Category } from "@/components/profile/category-types";
import { toast } from "@/lib/toast";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export default function EditProfilePage() {
    const router = useRouter();
    const params = useParams();
    const id = Array.isArray(params.id) ? params.id[0] : params.id;
    
    const { data: session, status } = useSession();
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [categories, setCategories] = useState<Category[]>([]);
    const [availableGroups, setAvailableGroups] = useState<string[]>([]);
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
                        <CategoryPicker
                            categories={categories}
                            selectedSlugs={oficioData.categorySlugs}
                            onToggle={toggleCategory}
                            onRequestCustom={() => setShowCustomCategoryModal(true)}
                            maxCategories={maxCategories}
                        />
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

                        <SocialLinksFields
                            facebook={oficioData.facebook}
                            instagram={oficioData.instagram}
                            whatsapp={oficioData.whatsapp}
                            onChange={(patch) => setOficioData((prev) => ({ ...prev, ...patch }))}
                        />

                        <DeliveryAndPaymentsFields
                            servicioDomicilio={oficioData.servicioDomicilio}
                            paymentMethods={oficioData.paymentMethods}
                            factura={oficioData.factura}
                            aceptaVales={oficioData.aceptaVales}
                            onChange={(patch) => setOficioData((prev) => ({ ...prev, ...patch }))}
                        />

                        <CustomCategoryModal
                            open={showCustomCategoryModal}
                            onClose={() => setShowCustomCategoryModal(false)}
                            name={newCategoryName}
                            onNameChange={setNewCategoryName}
                            group={newCategoryGroup}
                            onGroupChange={setNewCategoryGroup}
                            availableGroups={availableGroups}
                            onCreate={handleCreateCategory}
                            creating={isCreatingCategory}
                        />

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

                        <VisibilitySettings
                            values={{
                                showOwnerName: oficioData.showOwnerName,
                                showContact: oficioData.showContact,
                                showLocation: oficioData.showLocation,
                                showSchedule: oficioData.showSchedule,
                                showSocial: oficioData.showSocial,
                                showGallery: oficioData.showGallery,
                                showCatalog: oficioData.showCatalog,
                                reviewsVisible: oficioData.reviewsVisible,
                            }}
                            onChange={(key, checked) => setOficioData((prev) => ({ ...prev, [key]: checked }))}
                        />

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
