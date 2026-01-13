"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SubscriptionPlans } from "@/components/SubscriptionPlans";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, CreditCard } from "lucide-react";

interface UserProfile {
    id: number;
    email: string;
    role: string;
    subscriptions?: {
        id: number;
        planType: string;
        status: 'active' | 'inactive' | 'cancelled' | 'trialing';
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
                    
                    console.log('[SUSCRIPCION] User data:', data.user);
                    console.log('[SUSCRIPCION] Subscriptions:', data.user?.subscriptions);
                    
                    // Check if Mercadito User
                    // Priority 1: Active Subscription Type
                    const activeSub = data.user?.subscriptions?.find((s: any) => 
                        (s.status === 'active' || s.status === 'trialing')
                    );

                    console.log('[SUSCRIPCION] Active subscription found:', activeSub);

                    let isMercadito = false;

                    if (activeSub) {
                        // If they have an active sub, show that sub's family
                        isMercadito = activeSub.planType.includes('MERCADITO');
                    } else {
                        // Priority 2: Category (if no active paid/explicit sub)
                        if (data.oficios && data.oficios.length > 0) {
                            isMercadito = data.oficios.every((o: OficioProfile) => 
                                o.categories.some(c => c.slug === 'mi-mercadito')
                            );
                        }
                    }
                    
                    console.log('[SUSCRIPCION] isMercaditoUser:', isMercadito);
                    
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

    const getRelevantPlan = () => {
        if (!user) return undefined;
        const targetType = isMercaditoUser ? 'MERCADITO' : 'PROFESSIONAL';
        
        console.log('[getRelevantPlan] targetType:', targetType);
        console.log('[getRelevantPlan] user.subscriptions:', user.subscriptions);
        
        // Check for explicit active subscription of this type
        const explicitSub = user.subscriptions?.find(s => 
            (s.status === 'active' || s.status === 'trialing') && 
            s.planType.includes(targetType)
        );
        
        console.log('[getRelevantPlan] explicitSub:', explicitSub);
        
        if (explicitSub) {
            console.log('[getRelevantPlan] Returning planType:', explicitSub.planType);
            return explicitSub.planType;
        }
        
        // Default fallback: If I am in Mercadito mode, default is Free Mercadito. 
        // If Professional mode, default is Free Professional.
        const fallbackPlan = isMercaditoUser ? 'MERCADITO_FREE' : 'PROFESSIONAL_FREE';
        console.log('[getRelevantPlan] Returning fallback:', fallbackPlan);
        return fallbackPlan;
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

            <div className="bg-card rounded-3xl border shadow-sm p-6 md:p-8">
                <SubscriptionPlans 
                    type={isMercaditoUser ? 'MERCADITO' : 'PROFESSIONAL'}
                    currentPlan={getRelevantPlan()}
                    onSelect={handlePlanSelect}
                />
            </div>
        </div>
    );
}
