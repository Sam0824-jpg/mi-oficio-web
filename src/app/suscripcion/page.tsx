"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SubscriptionPlans } from "@/components/SubscriptionPlans";
import { getUserActivePlan } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, CreditCard, Store, Briefcase } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface UserProfile {
    id: number;
    email: string;
    role: string;
    subscriptions?: {
        id: number;
        planType: string;
        status: 'active' | 'inactive' | 'cancelled';
    }[];
}

interface OficioProfile {
    categories: { slug: string }[];
}

export default function SubscriptionPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<UserProfile | null>(null);
    const [isMercaditoUser, setIsMercaditoUser] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await fetch('/api/users/me', { cache: 'no-store' });
                if (res.ok) {
                    const data = await res.json();
                    setUser(data.user);
                    
                    // Check if Mercadito User
                    const activePlan = data.user ? getUserActivePlan(data.user) : 'PROFESSIONAL_FREE';
                    let isMercadito = activePlan.includes('MERCADITO');

                    if (!isMercadito && data.oficios && data.oficios.length > 0) {
                        isMercadito = data.oficios.every((o: OficioProfile) => 
                            o.categories.some(c => c.slug === 'mi-mercadito')
                        );
                    }
                    setIsMercaditoUser(isMercadito);
                    setLoading(false);
                } else {
                    if (res.status === 401 || res.status === 404) {
                        router.push('/login');
                        return; // Halt execution, loading stays true to prevent render
                    }
                    setError("No se pudo cargar la información de suscripción.");
                    setLoading(false);
                }
            } catch (err) {
                console.error(err);
                setError("Error de conexión.");
                setLoading(false);
            }
        };

        fetchProfile();
    }, [router]);

    const [activeTab, setActiveTab] = useState("professional");

    if (loading) {
        return (
            <div className="container mx-auto flex items-center justify-center min-h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="container mx-auto p-8 text-center max-w-md">
                <p className="text-red-500 mb-4">{error}</p>
                <Button onClick={() => window.location.reload()}>Reintentar</Button>
            </div>
        );
    }

    // Guard: If not loading, no error, but no user (redirecting or failed), do not render content
    if (!user) {
        return null;
    }

    // Add Tabs Imports if not present at top (will do in separate step or assume I need to replace imports too? I can do it here if I replace whole file or large chunk)
    // Actually, I'll replace the main component body logic.

    const handlePlanSelect = async (planType: string) => {
        setLoading(true);
        try {
            // Check if FREE or PAID
             const planPriceMap: Record<string, string | undefined> = {
                "PROFESSIONAL_BASIC": process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC,
                "PROFESSIONAL_PREMIUM": process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM,
                "MERCADITO_BASIC": process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_BASIC,
                "MERCADITO_PREMIUM": process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PREMIUM,
            };

            const priceId = planPriceMap[planType];

            if (priceId) {
                // Paid Plan -> Stripe
                const res = await fetch("/api/stripe/checkout", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ priceId, planType })
                });
                const data = await res.json();
                if (data.url) window.location.href = data.url;
                else throw new Error("Error iniciando pago");
            } else {
                // Free Plan -> API Upgrade
                const res = await fetch("/api/users/upgrade", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ planType })
                });

                if (!res.ok) throw new Error("Error al actualizar plan");
                
                // Force reload session/page to reflect role change
                // Or redirect to profile completion
                window.location.href = "/profile/complete"; 
            }

        } catch (err) {
            console.error(err);
            alert("Hubo un error al seleccionar el plan.");
            setLoading(false);
        }
    };

    return (
        <div className="container mx-auto py-8 px-4 max-w-5xl">
            <div className="mb-8 flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                     <h1 className="text-2xl font-bold flex items-center gap-2">
                        <CreditCard className="h-6 w-6 text-primary" />
                        Mi Suscripción
                    </h1>
                    <p className="text-muted-foreground text-sm">Gestiona tu plan y accede a mejores características</p>
                </div>
            </div>

            <Tabs defaultValue="professional" value={activeTab} onValueChange={setActiveTab} className="w-full">
                <div className="flex justify-center mb-8">
                    <TabsList className="grid w-full max-w-md grid-cols-2 h-auto p-1 bg-muted/50 rounded-full">
                        <TabsTrigger value="professional" className="rounded-full py-3 data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all duration-300">
                             <Briefcase className="w-4 h-4 mr-2"/> Profesional
                        </TabsTrigger>
                        <TabsTrigger value="mercadito" className="rounded-full py-3 data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all duration-300">
                             <Store className="w-4 h-4 mr-2"/> Mi Mercadito
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="professional" className="mt-0">
                    <div className="bg-card rounded-3xl border shadow-sm p-6 md:p-8">
                        <SubscriptionPlans 
                            type='PROFESSIONAL' 
                            currentPlan={user?.subscriptions?.find(s => s.status === 'active')?.planType}
                            onSelect={handlePlanSelect}
                        />
                    </div>
                </TabsContent>
                <TabsContent value="mercadito" className="mt-0">
                    <div className="bg-card rounded-3xl border shadow-sm p-6 md:p-8">
                        <SubscriptionPlans 
                            type='MERCADITO' 
                            currentPlan={user?.subscriptions?.find(s => s.status === 'active')?.planType}
                            onSelect={handlePlanSelect}
                        />
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
}
