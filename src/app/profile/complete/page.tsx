"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Briefcase, Loader2, ArrowLeft } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import { Label } from "@/components/ui/label";
import { LocationSection } from "@/components/profile/LocationSection";
import { CategoryPicker } from "@/components/profile/CategoryPicker";
import { CustomCategoryModal } from "@/components/profile/CustomCategoryModal";
import { SocialLinksFields } from "@/components/profile/SocialLinksFields";
import { DeliveryAndPaymentsFields } from "@/components/profile/DeliveryAndPaymentsFields";
import { VisibilitySettings } from "@/components/profile/VisibilitySettings";
import type { ProfileCategory as Category } from "@/components/profile/category-types";
import { SchedulePicker, Schedule } from "@/components/SchedulePicker";
import { ServiceKeywordsEditor, CatalogItem } from "@/components/ServiceKeywordsEditor";
import { SUBSCRIPTION_FEATURES, getUserActivePlan } from "@/lib/permissions";
import { toast } from "@/lib/toast";

export default function CompleteProfilePage() {
    const router = useRouter();
    const { data: session, status } = useSession();
    
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    
    // Data States
    const [userPlan, setUserPlan] = useState<string | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [availableGroups, setAvailableGroups] = useState<string[]>([]);

    // Custom Category State
    const [showCustomCategoryModal, setShowCustomCategoryModal] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState("");
    const [newCategoryGroup, setNewCategoryGroup] = useState("");
    const [isCreatingCategory, setIsCreatingCategory] = useState(false);

    // Form Data
    const [oficioData, setOficioData] = useState({
        categorySlugs: [] as string[],
        titulo: "",
        direccionText: "",
        googleMapsUrl: "",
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
        factura: false,
        aceptaVales: false,
        catalog: [] as CatalogItem[], // Initial empty catalog
        galleryImages: [] as string[], // New state for gallery images
        // Visibility Settings (Defaults)
        showOwnerName: true,
        showContact: true,
        showLocation: true,
        showSchedule: true,
        showSocial: true,
        showGallery: true,
        showCatalog: true,
        reviewsVisible: true
    });

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
            return;
        }

        const fetchData = async () => {
            try {
                // Fetch User Plan & Status
                const userRes = await fetch("/api/users/me");
                const userData = await userRes.json();
                
                if (userData.user) {
                    // FIX B+H: Usar getUserActivePlan() centralizado que ya verifica
                    // currentPeriodEnd. Solo permitir si hay plan activo válido.
                    const resolvedPlan = getUserActivePlan(userData.user);
                    const isFreePlan = resolvedPlan === 'PROFESSIONAL_FREE' || resolvedPlan === 'MERCADITO_FREE';

                    // Optimistic Check: Si viene de pago exitoso (?success=true), permitir siempre
                    const params = new URLSearchParams(window.location.search);
                    const isOptimisticSuccess = params.get('success') === 'true';

                    // Bloquear si: No hay plan activo pagado Y no es redirect post-pago
                    if (isFreePlan && !isOptimisticSuccess) {
                        console.log('[COMPLETE] Sin suscripción válida. Redirigiendo...');
                        router.push('/suscripcion');
                        return;
                    }

                    setUserPlan(resolvedPlan);
                }

                // Fetch categories
                const catRes = await fetch("/api/categories");
                const catData = await catRes.json();
                if (Array.isArray(catData)) {
                     const availableCategories = catData.filter((c: any) => c.slug !== 'mi-mercadito');
                     setCategories(availableCategories);
                     const groups = Array.from(new Set(availableCategories.map((c: any) => c.group).filter(Boolean))) as string[];
                     
                     // Sort groups alphabetically
                     groups.sort((a, b) => a.localeCompare(b));
                     
                     setAvailableGroups(groups);
                }

            } catch (error) {
                console.error("Error loading initial data", error);
                router.push('/profile'); // Fallback
            } finally {
                setIsLoading(false);
            }
        };

        if (status === "authenticated") {
            fetchData();
        }
    }, [status, router]);

    // Derived State
    const searchParams = useSearchParams();
    const typeParam = searchParams.get('type');
    const featurePlan = userPlan ? SUBSCRIPTION_FEATURES[userPlan as keyof typeof SUBSCRIPTION_FEATURES] : SUBSCRIPTION_FEATURES['PROFESSIONAL_FREE'];
    const maxCategories = featurePlan?.maxCategories || 3;
    const isMercadito = userPlan?.includes("MERCADITO") || typeParam === 'MERCADITO';

    // Handlers
    const toggleCategory = (slug: string) => {
        setOficioData(prev => {
            const current = prev.categorySlugs;
            if (current.includes(slug)) {
                return { ...prev, categorySlugs: current.filter(s => s !== slug) };
            } else {
                if (current.length >= maxCategories) {
                    toast.error(`Máximo ${maxCategories} categorías permitidas.`);
                    return prev;
                }
                return { ...prev, categorySlugs: [...current, slug] };
            }
        });
    };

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
                setCategories(prev => [...prev, newCat]);
                setOficioData(prev => {
                    const current = prev.categorySlugs;
                    if (!current.includes(newCat.slug)) {
                         if (current.length >= maxCategories) {
                             toast.error(`Categoría creada pero no seleccionada (Límite: ${maxCategories})`);
                             return prev; 
                         }
                         return { ...prev, categorySlugs: [...current, newCat.slug] };
                    }
                    return prev;
                });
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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // Removed manual validation as per user request (all fields optional)

        setIsSaving(true);
        try {
            // Ensure title has at least a fallback if empty string provided
            const finalData = {
                ...oficioData,
                titulo: oficioData.titulo || "Sin Título", // Fallback for DB requirement
            };

            // Force 'mi-mercadito' category if creating a Mercadito profile (selected via type=MERCADITO or Plan)
            if (isMercadito && !finalData.categorySlugs.includes('mi-mercadito')) {
                finalData.categorySlugs.push('mi-mercadito');
            }

            const res = await fetch("/api/oficios", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(finalData)
            });

            if (res.ok) {
                router.push("/profile");
                router.refresh();
            } else {
                const data = await res.json();
                console.error("Submission error:", data);
                toast.error(data.error || "Error al crear perfil. Revisa los datos.");
            }
        } catch (error) {
            console.error("Network error:", error);
            toast.error("Error de conexión al guardar el perfil.");
        } finally {
            setIsSaving(false);
        }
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
                        <Briefcase className="h-6 w-6 text-primary" /> 
                        {isMercadito ? "Completar Perfil Mercadito" : "Completar Perfil Profesional"}
                    </CardTitle>
                    <CardDescription>
                        Configura la información visible para tus clientes.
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
                        {!isMercadito && (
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
                                <Label className="text-sm font-medium">Nombre del Negocio / Título</Label>
                                <Input 
                                    placeholder={isMercadito ? "Ej. Antojitos Mary" : "Ej. Plomería Express"}
                                    value={oficioData.titulo}
                                    onChange={e => setOficioData({...oficioData, titulo: e.target.value})}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Teléfono de Contacto</Label>
                                <Input 
                                    placeholder="Ej. 55 1234 5678"
                                    value={oficioData.telefono}
                                    onChange={e => setOficioData({...oficioData, telefono: e.target.value})}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-sm font-medium">Descripción</Label>
                            <Input 
                                placeholder="Describe tus servicios..."
                                value={oficioData.descripcion}
                                onChange={e => setOficioData({...oficioData, descripcion: e.target.value})}
                            />
                        </div>

                        {/* Servicios / Productos (Solo Planes de Pago: Profesional y Mercadito) */}
                        {((userPlan === 'PROFESSIONAL_FREE' || userPlan === 'PROFESSIONAL_BASIC' || userPlan === 'PROFESSIONAL_PREMIUM' || userPlan === 'MERCADITO_FREE' || userPlan === 'MERCADITO_PLUS')) && (
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">
                                    Servicios / Productos Destacados (Máx {featurePlan?.maxProducts || 1})
                                </Label>
                                <p className="text-xs text-muted-foreground mb-2">
                                    Agrega palabras clave de tus servicios principales.
                                </p>
                                <ServiceKeywordsEditor 
                                    initialKeywords={oficioData.catalog as CatalogItem[]}
                                    onUpdate={(items) => setOficioData(prev => ({ ...prev, catalog: items }))}
                                    mode="controlled"
                                    maxItems={featurePlan?.maxProducts || 1}
                                />
                            </div>
                        )}

                        {/* Galería de Trabajos */}
                        {featurePlan?.canHaveGallery && (
                            <div className="space-y-2 border-t pt-4">
                                <Label className="text-sm font-medium">Galería de Trabajos (Opcional)</Label>
                                <p className="text-xs text-muted-foreground mb-2">
                                    Sube algunas fotos de tus trabajos anteriores o productos para que los clientes vean lo que haces. (Máx {featurePlan?.galleryLimit || 3})
                                </p>
                                <ImageUpload 
                                    value={oficioData.galleryImages}
                                    onChange={(urls) => setOficioData(prev => ({ ...prev, galleryImages: Array.isArray(urls) ? urls : [urls] }))}
                                    onRemove={(urlToRemove) => setOficioData(prev => ({ ...prev, galleryImages: prev.galleryImages.filter(u => u !== urlToRemove) }))}
                                    maxFiles={featurePlan?.galleryLimit || 3}
                                    className="w-24 h-24 sm:w-32 sm:h-32"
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
                            domicilioLabel={isMercadito ? "Hago entregas a domicilio" : "Ofrezco Servicio a Domicilio"}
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

                        {/* Ubicación */}
                        <div className="space-y-3 border-t pt-4">
                            <LocationSection 
                                lat={oficioData.lat} 
                                lng={oficioData.lng}
                                localidad={null}
                                estado={null}
                                direccionText={oficioData.direccionText}
                                googleMapsUrl={oficioData.googleMapsUrl}
                                onLocationChange={(data) => setOficioData(prev => ({ ...prev, ...data }))}
                            />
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
                             <Label className="text-sm font-medium mb-2 block">Horario de Atención</Label>
                             <SchedulePicker 
                                value={oficioData.schedule as unknown as Schedule}
                                onChange={(newSchedule) => setOficioData(prev => ({ ...prev, schedule: newSchedule }))}
                            />
                        </div>

                        <Button type="submit" className="w-full" disabled={isSaving}>
                            {isSaving ? <Loader2 className="animate-spin mr-2" /> : null}
                            Guardar y Finalizar
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
