"use client";

import { useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { LocationSection } from "@/components/profile/LocationSection";
import { CompleteProfileGallery } from "@/components/profile/CompleteProfileGallery";
import { CategoryPicker } from "@/components/profile/CategoryPicker";
import { CustomCategoryModal } from "@/components/profile/CustomCategoryModal";
import { SocialLinksFields } from "@/components/profile/SocialLinksFields";
import { DeliveryAndPaymentsFields } from "@/components/profile/DeliveryAndPaymentsFields";
import { VisibilitySettings } from "@/components/profile/VisibilitySettings";
import { BusinessLogoField } from "@/components/profile/BusinessLogoField";
import { BusinessBasicFields } from "@/components/profile/BusinessBasicFields";
import { FeaturedKeywordsField } from "@/components/profile/FeaturedKeywordsField";
import { ScheduleField } from "@/components/profile/ScheduleField";
import type { ProfileCategory as Category } from "@/components/profile/category-types";
import { Schedule } from "@/components/SchedulePicker";
import { CatalogItem } from "@/components/ServiceKeywordsEditor";
import { SUBSCRIPTION_FEATURES } from "@/lib/permissions";
import { CompleteProfileHeader, CompleteProfileLoading, CompleteProfileNav } from "@/components/profile/CompleteProfileChrome";
import { ProfileError } from "@/components/profile/ProfileChrome";
import { useCompleteProfile } from "@/hooks/useCompleteProfile";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

export default function CompleteProfilePage() {
    const router = useRouter();
    const {
        status,
        isLoading,
        error,
        userPlan,
        categories,
        setCategories,
        availableGroups,
    } = useCompleteProfile();

    const [isSaving, setIsSaving] = useState(false);
    const busyRef = useRef(false);

    // Custom Category State
    const [showCustomCategoryModal, setShowCustomCategoryModal] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState("");
    const [newCategoryGroup, setNewCategoryGroup] = useState("");
    const [isCreatingCategory, setIsCreatingCategory] = useState(false);
    const categoryBusyRef = useRef(false);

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
        if (isCreatingCategory || categoryBusyRef.current) return;
        if (!newCategoryName.trim() || !newCategoryGroup) {
            toast.error("Por favor ingresa el nombre y selecciona un grupo.");
            return;
        }
        categoryBusyRef.current = true;
        setIsCreatingCategory(true);
        try {
            const res = await fetch("/api/categories", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: newCategoryName, group: newCategoryGroup })
            });

            if (res.status === 401) {
                router.push(loginWithCallback());
                return;
            }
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
                toast.error(typeof data.error === "string" ? data.error : "Error al crear categoría");
            }
        } catch (error) {
            console.error(error);
            toast.error("Error de conexión");
        } finally {
            categoryBusyRef.current = false;
            setIsCreatingCategory(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSaving || busyRef.current) return;
        busyRef.current = true;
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

            if (res.status === 401) {
                router.push(loginWithCallback());
                return;
            }
            if (res.ok) {
                router.push("/profile");
                router.refresh();
            } else {
                const data = await res.json();
                console.error("Submission error:", data);
                toast.error(typeof data.error === "string" ? data.error : "Error al crear perfil. Revisa los datos.");
            }
        } catch (error) {
            console.error("Network error:", error);
            toast.error("Error de conexión al guardar el perfil.");
        } finally {
            busyRef.current = false;
            setIsSaving(false);
        }
    };

    if (status === "loading" || isLoading) return <CompleteProfileLoading />;

    if (error) {
        return <ProfileError error={error} onRetry={() => window.location.reload()} />;
    }

    return (
        <div className="container mx-auto p-4 md:p-8 max-w-3xl">
            <CompleteProfileNav onBack={() => router.push('/profile')} />

            <Card className="rounded-3xl shadow-lg border-muted/60">
                <CompleteProfileHeader isMercadito={!!isMercadito} />
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        
                        <BusinessLogoField
                            logo={oficioData.logo}
                            onChange={(logo) => setOficioData((prev) => ({ ...prev, logo }))}
                        />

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

                        <BusinessBasicFields
                            titulo={oficioData.titulo}
                            telefono={oficioData.telefono}
                            descripcion={oficioData.descripcion}
                            titlePlaceholder={isMercadito ? "Ej. Antojitos Mary" : "Ej. Plomería Express"}
                            onChange={(patch) => setOficioData((prev) => ({ ...prev, ...patch }))}
                        />

                        {((userPlan === 'PROFESSIONAL_FREE' || userPlan === 'PROFESSIONAL_BASIC' || userPlan === 'PROFESSIONAL_PREMIUM' || userPlan === 'MERCADITO_FREE' || userPlan === 'MERCADITO_PLUS')) && (
                            <FeaturedKeywordsField
                                catalog={oficioData.catalog as CatalogItem[]}
                                maxItems={featurePlan?.maxProducts || 1}
                                onChange={(items) => setOficioData((prev) => ({ ...prev, catalog: items }))}
                            />
                        )}

                        {featurePlan?.canHaveGallery && (
                            <CompleteProfileGallery
                                images={oficioData.galleryImages}
                                maxFiles={featurePlan?.galleryLimit || 3}
                                onChange={(urls) => setOficioData((prev) => ({ ...prev, galleryImages: urls }))}
                                onRemove={(urlToRemove) => setOficioData((prev) => ({
                                    ...prev,
                                    galleryImages: prev.galleryImages.filter((u) => u !== urlToRemove),
                                }))}
                            />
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

                        <ScheduleField
                            schedule={oficioData.schedule as unknown as Schedule}
                            onChange={(schedule) => setOficioData((prev) => ({ ...prev, schedule }))}
                        />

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
