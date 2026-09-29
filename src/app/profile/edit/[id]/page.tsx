"use client";

import { useState, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { Schedule } from "@/components/SchedulePicker";
import { CatalogItem } from "@/components/ServiceKeywordsEditor";
import { SUBSCRIPTION_FEATURES } from "@/lib/permissions";

import { LocationSection } from "@/components/profile/LocationSection";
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
import { ProfileGalleryEditor } from "@/components/profile/ProfileGalleryEditor";
import { EditProfileHeader, EditProfileLoading, EditProfileNav } from "@/components/profile/EditProfileChrome";
import { ProfileError } from "@/components/profile/ProfileChrome";
import { useEditProfile } from "@/hooks/useEditProfile";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

export default function EditProfilePage() {
    const router = useRouter();
    const params = useParams();
    const id = Array.isArray(params.id) ? params.id[0] : params.id;

    const {
        status,
        isLoading,
        error,
        userPlan,
        categories,
        setCategories,
        availableGroups,
        oficioData,
        setOficioData,
    } = useEditProfile(id);

    const [isSaving, setIsSaving] = useState(false);
    const busyRef = useRef(false);
    const [showCustomCategoryModal, setShowCustomCategoryModal] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState("");
    const [newCategoryGroup, setNewCategoryGroup] = useState("");
    const [isCreatingCategory, setIsCreatingCategory] = useState(false);
    const categoryBusyRef = useRef(false);

    const featurePlan = userPlan ? SUBSCRIPTION_FEATURES[userPlan as keyof typeof SUBSCRIPTION_FEATURES] : SUBSCRIPTION_FEATURES['PROFESSIONAL_FREE'];
    const maxCategories = featurePlan.maxCategories || 3;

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
                             toast.error(`Categoría creada, pero no seleccionada porque el límite es ${maxCategories} para tu plan.`);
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
            const res = await fetch(`/api/oficios/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(oficioData)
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
                toast.error(typeof data.error === "string" ? data.error : "Error al actualizar el perfil");
            }
        } catch (error) {
            console.error(error);
            toast.error("Error de conexión");
        } finally {
            busyRef.current = false;
            setIsSaving(false);
        }
    };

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

    if (status === "loading" || isLoading) return <EditProfileLoading />;

    if (error) {
        return <ProfileError error={error} onRetry={() => window.location.reload()} />;
    }

    return (
        <div className="container mx-auto p-4 md:p-8 max-w-3xl">
            <EditProfileNav onBack={() => router.push('/profile')} />

            <Card className="rounded-3xl shadow-lg border-muted/60">
                <EditProfileHeader />
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <BusinessLogoField
                            logo={oficioData.logo}
                            onChange={(logo) => setOficioData((prev) => ({ ...prev, logo }))}
                        />

                        {(!userPlan?.includes("MERCADITO")) && (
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
                            onChange={(patch) => setOficioData((prev) => ({ ...prev, ...patch }))}
                        />

                        {((userPlan === 'PROFESSIONAL_BASIC' || userPlan === 'PROFESSIONAL_PREMIUM' || userPlan === 'MERCADITO_PLUS' || userPlan === 'MERCADITO_FREE')) && (
                            <FeaturedKeywordsField
                                catalog={oficioData.catalog as CatalogItem[]}
                                maxItems={featurePlan?.maxProducts || 5}
                                onChange={(items) => setOficioData((prev) => ({ ...prev, catalog: items }))}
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

                        {id && (
                        <ProfileGalleryEditor
                            oficioId={id}
                            fotos={oficioData.fotos}
                            onFotosChange={(update) => setOficioData((prev) => ({ ...prev, fotos: update(prev.fotos) }))}
                            galleryLimit={featurePlan.galleryLimit || 10}
                        />
                        )}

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
                            Guardar Cambios
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
