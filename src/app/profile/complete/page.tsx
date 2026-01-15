"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Briefcase, Loader2, ArrowLeft, Facebook, Instagram, Home, MessageCircle, AlertTriangle } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { LocationSection } from "@/components/profile/LocationSection";
import { SchedulePicker, Schedule } from "@/components/SchedulePicker";
import { ServiceKeywordsEditor, CatalogItem } from "@/components/ServiceKeywordsEditor";
import { SUBSCRIPTION_FEATURES, getUserActivePlan } from "@/lib/permissions";

interface Category {
  id: number;
  name: string;
  slug: string;
  group?: string;
}

export default function CompleteProfilePage() {
    const router = useRouter();
    const { data: session, status } = useSession();
    
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    
    // Data States
    const [userPlan, setUserPlan] = useState<string | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [availableGroups, setAvailableGroups] = useState<string[]>([]);
    const [searchQuery, setSearchQuery] = useState("");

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
        catalog: [] as CatalogItem[], // Initial empty catalog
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

    const normalizeText = (text: string) => {
        return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    };

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
            return;
        }

        const fetchData = async () => {
            try {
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

                // Fetch User Plan
                const userRes = await fetch("/api/users/me");
                const userData = await userRes.json();
                if (userData.user) {
                    setUserPlan(getUserActivePlan(userData.user));
                }
            } catch (error) {
                console.error("Error loading initial data", error);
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

    const groupCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        categories.forEach(c => {
            if (c.group) counts[c.group] = (counts[c.group] || 0) + 1;
        });
        return counts;
    }, [categories]);

    const filteredCategories = categories.filter(cat => 
        normalizeText(cat.name).includes(normalizeText(searchQuery))
    );

    const filteredGroups = Array.from(new Set(filteredCategories.map(c => c.group).filter(Boolean))) as string[];
    filteredGroups.sort((a, b) => (groupCounts[b] || 0) - (groupCounts[a] || 0));

    // Handlers
    const toggleCategory = (slug: string) => {
        setOficioData(prev => {
            const current = prev.categorySlugs;
            if (current.includes(slug)) {
                return { ...prev, categorySlugs: current.filter(s => s !== slug) };
            } else {
                if (current.length >= maxCategories) {
                    alert(`Máximo ${maxCategories} categorías permitidas.`);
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

    const handleCreateCategory = async () => {
        if (!newCategoryName.trim() || !newCategoryGroup) {
            alert("Por favor ingresa el nombre y selecciona un grupo.");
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
                             alert(`Categoría creada pero no seleccionada (Límite: ${maxCategories})`);
                             return prev; 
                         }
                         return { ...prev, categorySlugs: [...current, newCat.slug] };
                    }
                    return prev;
                });
                setNewCategoryName("");
                setNewCategoryGroup("");
                setShowCustomCategoryModal(false);
                alert("¡Categoría creada exitosamente!");
            } else {
                const data = await res.json();
                alert(data.error || "Error al crear categoría");
            }
        } catch (error) {
            console.error(error);
            alert("Error de conexión");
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
                alert(data.error || "Error al crear perfil. Revisa los datos.");
            }
        } catch (error) {
            console.error("Network error:", error);
            alert("Error de conexión al guardar el perfil.");
        } finally {
            setIsSaving(false);
        }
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
                        <div className="space-y-2">
                            <Label className="text-sm font-medium">
                                Categorías ({maxCategories >= 999 ? "Ilimitadas" : `Máx ${maxCategories}`})
                            </Label>
                            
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
                        {((userPlan === 'PROFESSIONAL_BASIC' || userPlan === 'PROFESSIONAL_PREMIUM' || userPlan === 'MERCADITO_BASIC' || userPlan === 'MERCADITO_PREMIUM')) && (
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
                                <Label className="text-sm font-medium flex items-center gap-2">
                                    <Facebook className="h-4 w-4 text-blue-600" /> Facebook (Opcional)
                                </Label>
                                <Input 
                                    placeholder="https://facebook.com/tu-pagina"
                                    value={oficioData.facebook}
                                    onChange={e => setOficioData({...oficioData, facebook: e.target.value})}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm font-medium flex items-center gap-2">
                                    <Instagram className="h-4 w-4 text-pink-600" /> Instagram (Opcional)
                                </Label>
                                <Input 
                                    placeholder="https://instagram.com/tu-usuario"
                                    value={oficioData.instagram}
                                    onChange={e => setOficioData({...oficioData, instagram: e.target.value})}
                                />
                            </div>
                            <div className="space-y-2 col-span-2">
                                <Label className="text-sm font-medium flex items-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-green-600">
                                      <path fillRule="evenodd" clipRule="evenodd" d="M13.601 2.326A7.854 7.854 0 0 0 8.001 0C3.697 0 .185 3.513.185 7.817c0 1.378.36 2.724 1.045 3.934l-1.096 4.002 4.099-1.074a7.842 7.842 0 0 0 3.768.96h.004c4.304 0 7.818-3.513 7.818-7.818 0-2.09-.815-4.056-2.293-5.533zm-4.306 9.407a5 5 0 0 1-2.91-1.01l-.208-.124-1.282 3.336 3.42-1.096.196.117a5.55 5.55 0 0 1 2.876.8 6.4 6.4 0 0 1 4.58-9.08 6.4 6.4 0 0 1 4.58 9.08 5 5 0 0 1-5.18 3.97zm.58-10.42a6.38 6.38 0 0 1 4.54 1.87 6.38 6.38 0 0 1 1.87 4.54 6.38 6.38 0 0 1-1.87 4.54 6.38 6.38 0 0 1-4.54-1.87 6.38 6.38 0 0 1-4.54-1.87 6.38 6.38 0 0 1 1.87-4.54 6.38 6.38 0 0 1 4.54-1.87z M11.42 9.489c-.198-.1-.198-.1-.595-.3-.396-.198-2.18-.893-2.278-.893-.1 0-.198.05-.298.15-.1.1-.396.496-.495.595-.1.1-.198.05-.396-.05-.198-.1-1.785-1.091-2.48-2.38-.1-.198 0-.298.1-.397.05-.05.15-.15.248-.248.1-.1.1-.15.198-.248.1-.1.05-.198-.05-.397-.1-.198-.396-1.09-.594-1.488-.198-.4-.397-.3-.496-.3-.1 0-.198 0-.297 0-.1 0-.397.05-.595.248-.198.248-1.587 1.289-1.587 3.373 0 2.083 1.487 3.769 1.685 4.067.198.297 3.076 4.664 7.234 4.664.298 0 .595-.05.793-.1.198-.05.397-.15.595-.248.198-.1.397-.595.496-1.587.1-.992.1-1.587.05-1.686-.05-.1-.198-.15-.397-.248z"/>
                                    </svg> WhatsApp (Opcional)
                                </Label>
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
                                <Home className="h-4 w-4" /> {isMercadito ? "Hago entregas a domicilio" : "Ofrezco Servicio a Domicilio"}
                            </Label>
                        </div>

                         {/* Métodos de Pago */}
                         <div className="space-y-2">
                            <Label className="text-sm font-medium">Métodos de Pago Aceptados</Label>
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
                                        <Label className="text-sm font-medium">Nombre del Servicio</Label>
                                        <Input 
                                            placeholder="Ej. Paseador de Perros" 
                                            value={newCategoryName}
                                            onChange={(e) => setNewCategoryName(e.target.value)}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label className="text-sm font-medium">Categoría Principal (Grupo)</Label>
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

                        {/* Ubicación */}
                        <div className="space-y-3 border-t pt-4">
                            <LocationSection 
                                lat={oficioData.lat} 
                                lng={oficioData.lng} 
                                direccionText={oficioData.direccionText}
                                googleMapsUrl={oficioData.googleMapsUrl}
                                onLocationChange={(data) => setOficioData(prev => ({ ...prev, ...data }))}
                            />
                        </div>

                         {/* Configuración de Visibilidad - ADDED AS PER STANDARDIZATION */}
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

// Add Plus icon needed
function Plus({ className }: { className?: string }) {
    return (
        <svg 
            xmlns="http://www.w3.org/2000/svg" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            className={className}
        >
            <path d="M5 12h14" />
            <path d="M12 5v14" />
        </svg>
    )
}
