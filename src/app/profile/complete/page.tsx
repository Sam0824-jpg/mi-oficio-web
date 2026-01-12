"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Briefcase, Loader2, MapPin, ArrowLeft, Facebook, Instagram, Home, Plus, Store, User, MessageCircle, AlertTriangle } from "lucide-react";

// ... (skipping unchanged parts)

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
import dynamic from "next/dynamic";
import { SchedulePicker, Schedule } from "@/components/SchedulePicker";
import Link from "next/link";
import ImageUpload from "@/components/ImageUpload";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ServiceKeywordsEditor, CatalogItem } from "@/components/ServiceKeywordsEditor";
import { SUBSCRIPTION_FEATURES } from "@/lib/permissions";
import { LocationSection } from "@/components/profile/LocationSection";
import { SubscriptionPlans } from "@/components/SubscriptionPlans";

interface Category {
  id: number;
  name: string;
  slug: string;
  group?: string;
}

export default function CompleteProfilePage() {
    const router = useRouter();
    const { data: session, status } = useSession();
    const [isLoading, setIsLoading] = useState(false);
    const [isCheckingPlan, setIsCheckingPlan] = useState(true); 
    const [categories, setCategories] = useState<Category[]>([]);
    const [availableGroups, setAvailableGroups] = useState<string[]>([]);
    
    // Step 0: Type Selection (Professional vs Mercadito)
    // Step 1: Plan Selection (New)
    // Step 2: Form Details
    const [step, setStep] = useState<0 | 1 | 2>(0);
    const [isMercadito, setIsMercadito] = useState(false);

    // Custom Category State
    const [showCustomCategoryModal, setShowCustomCategoryModal] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState("");
    const [newCategoryGroup, setNewCategoryGroup] = useState("");
    const [isCreatingCategory, setIsCreatingCategory] = useState(false);

    const [oficioData, setOficioData] = useState({
        categorySlugs: [] as string[],
        titulo: "",
        direccionText: "",
        googleMapsUrl: "", 
        facebook: "",
        instagram: "",
        telefono: "",
        whatsapp: "",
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
        paymentMethods: [] as string[]
    });

    // Catalog Items State (Simplified for keywords)
    const [catalogItems, setCatalogItems] = useState<CatalogItem[]>([]);

    const [existingOficios, setExistingOficios] = useState<any[]>([]);

    const [userPlan, setUserPlan] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");

    // Helper for normalizing text (remove accents, lowercase)
    const normalizeText = (text: string) => {
        return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    };

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
        }

        // Fetch user profile to check existing oficios
        fetch('/api/users/me')
            .then(res => res.json())
            .then(data => {
                if (data.oficios) {
                    setExistingOficios(data.oficios);
                }
                // Store active plan
                if (data.user && data.user.subscriptions && data.user.subscriptions.length > 0) {
                    // Sort by date desc to get the latest
                    const sortedSubs = data.user.subscriptions.sort((a: any, b: any) => 
                        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                    );
                    const latest = sortedSubs[0]; 
                    
                    if (latest) {
                        const plan = latest.planType;
                        setUserPlan(plan);

                        // If Professional Premium, force type selection (Step 0) but they skip plan later
                        if (plan === 'PROFESSIONAL_PREMIUM') {
                             setStep(0);
                        } 
                        else if (plan.includes("MERCADITO")) {
                            setIsMercadito(true);
                            setStep(2);
                        } else if (plan.includes("PROFESSIONAL")) {
                            setIsMercadito(false);
                            setStep(2);
                        }
                    }
                }
            })
            .catch(err => console.error(err))
            .finally(() => setIsCheckingPlan(false));
        
        // Fetch categories
        fetch("/api/categories")
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) {
                    // Filter out 'mi-mercadito' from selection list
                    const availableCategories = data.filter((c: any) => c.slug !== 'mi-mercadito');
                    setCategories(availableCategories);
                    
                    const groups = Array.from(new Set(availableCategories.map((c: any) => c.group).filter(Boolean))) as string[];
                    
                    // Calculate total count per group
                    // Calculate total categories per group
                    const groupCounts: Record<string, number> = {};
                    availableCategories.forEach((c: any) => {
                        const g = c.group;
                        if (g) {
                            groupCounts[g] = (groupCounts[g] || 0) + 1;
                        }
                    });

                    // Sort groups by total count of categories (descending)
                    groups.sort((a, b) => (groupCounts[b] || 0) - (groupCounts[a] || 0));

                    setAvailableGroups(groups);
                }
            })
            .catch(err => console.error("Error loading categories:", err));
    }, [status, router]);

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
    filteredGroups.sort((a, b) => (groupCounts[b] || 0) - (groupCounts[a] || 0));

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
                
                // Add to local state
                setCategories(prev => [...prev, newCat]);
                
                // Select it
                setOficioData(prev => {
                    const current = prev.categorySlugs;
                    if (!current.includes(newCat.slug)) {
                         // Check limit
                         if (current.length >= maxCategories) {
                             alert(`Categoría creada, pero no seleccionada porque ya tienes ${maxCategories}. Desmarca alguna para seleccionarla.`);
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

    const handleCheckout = async (planType: string, priceId: string) => {
        setIsLoading(true);
        try {
            const res = await fetch("/api/stripe/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    priceId,
                    planType,
                    // Pass success_url to returning
                    successUrl: `${window.location.origin}/profile/complete`,
                    cancelUrl: `${window.location.origin}/profile/complete`
                })
            });

            const data = await res.json();
            
            if (data.url) {
                window.location.href = data.url;
            } else {
                throw new Error("No URL returned");
            }

        } catch (error) {
            console.error(error);
            alert("Error al iniciar suscripción");
            setIsLoading(false);
        }
    };

    const handlePlanSelect = (planType: string) => {
        // Check if Free
        if (planType.includes("FREE")) {
            setStep(2);
            return;
        }

        // Identify Price ID
        let priceId = "";
        if (planType === "PROFESSIONAL_BASIC") priceId = process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC || "";
        if (planType === "PROFESSIONAL_PREMIUM") priceId = process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM || "";
        if (planType === "MERCADITO_BASIC") priceId = process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_BASIC || "";
        if (planType === "MERCADITO_PREMIUM") priceId = process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PREMIUM || "";

        if (priceId) {
            handleCheckout(planType, priceId);
        } else {
            alert("Error de configuración del plan");
        }
    };

    const handleTypeSelect = (type: 'PROFESSIONAL' | 'MERCADITO') => {
        if (type === 'MERCADITO') {
            setIsMercadito(true);
        } else {
            setIsMercadito(false);
        }
        
        // If Premium, skip Plan Selection (Step 1)
        if (userPlan === 'PROFESSIONAL_PREMIUM') {
            setStep(2);
        } else {
            setStep(1);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            // Auto-assign category for Mercadito
            const payload = { ...oficioData, catalogItems };
            
            if (isMercadito) {
                // Ensure mi-mercadito tag is present without removing user selections
                if (!payload.categorySlugs.includes("mi-mercadito")) {
                    payload.categorySlugs.push("mi-mercadito");
                }
            } else {
                if (payload.categorySlugs.length === 0) {
                    alert("Selecciona al menos una categoría");
                    setIsLoading(false);
                    return;
                }
            }

            const res = await fetch("/api/oficios", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                router.push("/profile");
                router.refresh();
            } else {
                const data = await res.json();
                alert(data.error || "Error al crear el perfil");
            }
        } catch (error) {
            console.error(error);
            alert("Error de conexión");
        } finally {
            setIsLoading(false);
        }
    };

    // Determine Max Categories based on Plan
    const featurePlan = userPlan ? SUBSCRIPTION_FEATURES[(userPlan as unknown) as keyof typeof SUBSCRIPTION_FEATURES] : null;
    const maxCategories = featurePlan?.maxCategories || 3; 

    const toggleCategory = (slug: string) => {
        setOficioData(prev => {
            const current = prev.categorySlugs;
            
            if (current.includes(slug)) {
                return { ...prev, categorySlugs: current.filter(s => s !== slug) };
            } else {
                if (current.length >= maxCategories) {
                    alert(`El límite es de ${maxCategories} categoría${maxCategories > 1 ? 's' : ''} para tu plan.`);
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

    if (status === "loading" || isCheckingPlan) return <div className="flex justify-center items-center h-screen"><Loader2 className="animate-spin" /></div>;

    // STEP 0: TYPE SELECTION
    if (step === 0) {
        return (
            <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] py-12 px-4">
                <Card className="w-full max-w-md rounded-3xl shadow-lg border-muted/60">
                    <CardHeader>
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className="absolute left-4 top-4" 
                            onClick={() => router.back()}
                        >
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Volver
                        </Button>
                        <CardTitle className="text-2xl font-bold text-center pt-4">Nuevo Perfil</CardTitle>
                        <CardDescription className="text-center">
                            ¿Qué tipo de perfil deseas agregar?
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        <button
                            onClick={() => handleTypeSelect("PROFESSIONAL")}
                            className="flex flex-col items-center justify-center p-6 border-2 rounded-3xl hover:border-primary hover:bg-secondary/50 transition-all duration-200 group"
                        >
                            <div className="p-4 rounded-full bg-secondary text-primary mb-4 group-hover:scale-110 transition-transform">
                                <Briefcase className="h-8 w-8" />
                            </div>
                            <h3 className="font-bold text-lg">Profesional</h3>
                            <p className="text-sm text-muted-foreground text-center mt-1">
                                Ofrezco servicios (Plomería, Abogado, etc.)
                            </p>
                        </button>

                        <button
                            onClick={() => handleTypeSelect("MERCADITO")}
                            className="flex flex-col items-center justify-center p-6 border-2 rounded-3xl hover:border-primary hover:bg-secondary/50 transition-all duration-200 group"
                        >
                            <div className="p-4 rounded-full bg-secondary text-primary mb-4 group-hover:scale-110 transition-transform">
                                <Store className="h-8 w-8" />
                            </div>
                            <h3 className="font-bold text-lg">Mi Mercadito</h3>
                            <p className="text-sm text-muted-foreground text-center mt-1">
                                Vendo productos (Ropa, Comida, etc.)
                            </p>
                        </button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // STEP 1: PLAN SELECTION
    if (step === 1) {
        return (
            <div className="container mx-auto p-4 md:p-8 max-w-5xl">
                <div className="mb-6">
                    <Button variant="ghost" className="mb-4" onClick={() => setStep(0)}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver a Tipo de Perfil
                    </Button>
                    <h2 className="text-3xl font-bold text-center">Elige tu Plan</h2>
                    <p className="text-center text-muted-foreground mt-2">
                        Selecciona el plan que mejor se adapte a tus necesidades para {isMercadito ? "tu Tienda" : "tu Negocio"}.
                    </p>
                </div>
                
                <SubscriptionPlans 
                    type={isMercadito ? 'MERCADITO' : 'PROFESSIONAL'} 
                    currentPlan={userPlan || ''} 
                    onSelect={handlePlanSelect} 
                />
            </div>
        );
    }

    // STEP 2: PROFILE FORM
    return (
        <div className="container mx-auto p-4 md:p-8 max-w-3xl">
            <Button variant="ghost" className="mb-4" onClick={() => userPlan ? router.push('/profile') : setStep(1)}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Volver
            </Button>
            
            <Card className="rounded-3xl shadow-lg border-muted/60">
                <CardHeader>
                    <CardTitle className="text-2xl flex items-center gap-2">
                        {isMercadito ? <Store className="h-6 w-6 text-primary" /> : <Briefcase className="h-6 w-6 text-primary" />}
                        {isMercadito ? "Configurar Mi Mercadito" : "Completar Perfil Profesional"}
                    </CardTitle>
                    <CardDescription>
                        {isMercadito ? "Ingresa los datos de tu tienda o puesto." : "Ingresa los datos de tu negocio para que los clientes puedan encontrarte."}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Logo Upload */}
                        <div className="flex flex-col items-center space-y-4 mb-6">
                            <Label className="text-base font-medium">{isMercadito ? "Foto de Perfil / Logo" : "Logo del Negocio"}</Label>
                            <div className="w-32 h-32">
                                <ImageUpload 
                                    value={oficioData.logo}
                                    onChange={(url) => setOficioData(prev => ({ ...prev, logo: url as string }))}
                                    onRemove={() => setOficioData(prev => ({ ...prev, logo: "" }))}
                                    className="h-32 w-32 rounded-full"
                                />
                            </div>
                        </div>

                        {/* Categorías - Hidden for Mi Mercadito */}
                        {!isMercadito && (
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Categorías (Máx {maxCategories})</label>
                            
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
                            
                            <div className="pt-2">
                                <Button 
                                    type="button" 
                                    variant="ghost" 
                                    size="sm" 
                                    className="w-full text-primary hover:bg-primary/5 hover:text-primary font-medium flex items-center justify-center gap-2 h-11 rounded-xl transition-all border border-transparent hover:border-primary/10"
                                    onClick={() => setShowCustomCategoryModal(true)}
                                >
                                    <Plus className="h-4 w-4" /> ¿No encuentras tu servicio? Agrégalo aquí
                                </Button>
                            </div>
                        </div>
                        )}

                        {/* Servicios / Productos (Only if allowed by plan and not Mi Mercadito) */}
                        {!isMercadito && (featurePlan?.maxProducts || 0) > 0 && (
                            <div className="space-y-3 pt-4 border-t">
                                <label className="text-sm font-medium flex items-center gap-2">
                                    <Store className="h-4 w-4 text-primary" /> ¿Qué servicios o productos ofreces?
                                </label>
                                <p className="text-xs text-muted-foreground">
                                    Agrega palabras clave para que te encuentren más fácil (Máx {featurePlan?.maxProducts}).
                                </p>
                                <div className="bg-secondary/10 p-4 rounded-xl border border-border/50">
                                    <ServiceKeywordsEditor 
                                        initialKeywords={catalogItems}
                                        onUpdate={setCatalogItems}
                                        mode="controlled"
                                        maxItems={featurePlan?.maxProducts}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Datos Básicos */}
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    {isMercadito ? "Nombre de tu Puesto / Tienda" : "Nombre del Negocio / Título"}
                                </label>
                                <Input 
                                    required 
                                    placeholder={isMercadito ? "Ej. Antojitos Mary" : "Ej. Plomería Express"}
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
                                placeholder={isMercadito ? "Vendo ropa y accesorios..." : "Describe tus servicios..."}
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
                        </div>

                        {/* WhatsApp */}
                        <div className="space-y-2">
                             <label className="text-sm font-medium flex items-center gap-2">
                                <MessageCircle className="h-4 w-4 text-green-600" /> WhatsApp (Opcional)
                            </label>
                            <Input 
                                placeholder="Ej. 55 1234 5678"
                                value={oficioData.whatsapp}
                                onChange={e => setOficioData({...oficioData, whatsapp: e.target.value})}
                            />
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

                        {/* Horario */}
                        <div className="pt-2">
                            <label className="text-sm font-medium mb-2 block">Horario de Atención</label>
                            <SchedulePicker 
                                value={oficioData.schedule as unknown as Schedule}
                                onChange={(newSchedule) => setOficioData(prev => ({ ...prev, schedule: newSchedule }))}
                            />
                        </div>

                        <Button type="submit" className="w-full" disabled={isLoading}>
                            {isLoading ? <Loader2 className="animate-spin mr-2" /> : null}
                            Guardar Perfil
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
