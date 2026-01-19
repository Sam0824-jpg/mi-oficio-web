"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SubscriptionPlans } from "@/components/SubscriptionPlans";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, CreditCard } from "lucide-react";
import { PLAN_PRIORITY } from "@/lib/permissions";

interface UserProfile {
    id: number;
    email: string;
    role: string;
    subscriptions?: {
        id: number;
        planType: string;
        status: 'active' | 'inactive' | 'cancelled' | 'trialing' | 'incomplete' | 'past_due' | 'unpaid';
        currentPeriodEnd?: string; // Prisma returns ISO string
        createdAt?: string; // Prisma returns ISO string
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

    // Cancellation State
    const [isCancelling, setIsCancelling] = useState(false);
    const [showCancelDialog, setShowCancelDialog] = useState(false);
    const [cancelSuccess, setCancelSuccess] = useState(false);


    useEffect(() => {
        let isCancelled = false;
        let pollCount = 0;
        const maxPolls = 5;

        // Function to perform the auto-heal sync loop
        const startAutoHeal = async () => {
             const runSync = async () => {
                if (isCancelled || pollCount >= maxPolls) return;
                
                try {
                    console.log(`[AUTO_HEAL] Sync attempt ${pollCount + 1}/${maxPolls}`);
                    const res = await fetch('/api/stripe/sync', { method: 'POST' });
                    const data = await res.json();
                    
                    if (data.status === 'active' || data.status === 'trialing') {
                        console.log(`[AUTO_HEAL] Success! Status is now ${data.status}. Reloading...`);
                        window.location.reload();
                        return; // Stop polling
                    } else if (data.status === 'incomplete') {
                        console.log(`[AUTO_HEAL] Still incomplete. Retrying in 3s...`);
                        pollCount++;
                        setTimeout(runSync, 3000);
                    }
                } catch (e) {
                    console.error("[AUTO_HEAL] Error:", e);
                }
             };

             // Initial kick-off
             runSync();
        };


        const fetchProfile = async () => {
            try {
                // OPTIMISTIC PRE-CHECK via URL
                const params = new URLSearchParams(window.location.search);
                const isOptimisticSuccess = params.get('success') === 'true';
                const optimisticPlanType = params.get('planType');

                const res = await fetch('/api/users/me', { cache: 'no-store' });
                if (res.ok) {
                    const data = await res.json();
                    setUser(data.user);
                    
                    console.log('[SUSCRIPCION] User data:', data.user);
                    
                    // Filter and Sort Subscriptions (Robust Logic Matching Backend)
                    const subscriptions = data.user?.subscriptions || [];
                    const sortedSubs = [...subscriptions].sort((a: any, b: any) => {
                        // 1. Plan Priority
                        const priorityA = PLAN_PRIORITY[a.planType] || 0;
                        const priorityB = PLAN_PRIORITY[b.planType] || 0;
                        if (priorityA !== priorityB) return priorityB - priorityA;

                        // 2. Status Priority
                        const getStatusScore = (s: string) => {
                            if (s === 'active' || s === 'trialing') return 10;
                            if (s === 'incomplete') return 5;
                            return 0;
                        };
                        const scoreA = getStatusScore(a.status);
                        const scoreB = getStatusScore(b.status);
                        if (scoreA !== scoreB) return scoreB - scoreA;

                        // 3. Date Priority
                        const dateA = new Date(a.createdAt || 0).getTime();
                        const dateB = new Date(b.createdAt || 0).getTime();
                        return dateB - dateA;
                    });

                    // Pick the top one regarding DB
                    let activeSub = sortedSubs[0];

                    // AGGRESSIVE OPTIMISTIC OVERRIDE: If success=true, ALWAYS force status to 'active'
                    if (isOptimisticSuccess && optimisticPlanType) {
                         console.log("[SUSCRIPCION] Payment success detected! Forcing status to 'active' optimistically.");
                         // UNCONDITIONALLY override to active status when payment succeeds
                         activeSub = {
                             ...activeSub,
                             id: activeSub?.id || 0,
                             planType: optimisticPlanType,
                             status: 'active' as const, // FORCE ACTIVE - User just paid!
                             currentPeriodEnd: activeSub?.currentPeriodEnd || new Date(Date.now() + 30*24*60*60*1000).toISOString(),
                             createdAt: activeSub?.createdAt || new Date().toISOString()
                         };
                    }

                    // CHECK FOR AUTO-HEAL TRIGGER
                    // If the WINNING subscription is 'incomplete' (and NOT optimistically fixed), we must poll.
                    if (activeSub && activeSub.status === 'incomplete' && !isOptimisticSuccess) {
                        console.log('[SUSCRIPCION] Active subscription is seemingly incomplete. Starting Auto-Heal poller.');
                        startAutoHeal();
                    }


                    let isMercadito = false;
                    if (activeSub) {
                        isMercadito = activeSub.planType.includes('MERCADITO');
                    } else {
                        if (data.oficios && data.oficios.length > 0) {
                            isMercadito = data.oficios.every((o: OficioProfile) => 
                                o.categories.some(c => c.slug === 'mi-mercadito')
                            );
                        }
                    }
                    
                    setIsMercaditoUser(isMercadito);
                    setLoading(false);
                } else {
                    if (res.status === 401 || res.status === 404) {
                        router.push('/login');
                        return; // Halt execution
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

        const syncAndFetch = async () => {
             // 1. Fetch Profile IMMEDIATELY to show cached/local data fast
             await fetchProfile();

             // 2. Run Sync in background (don't block UI)
             try {
                // We use POST now to avoid 405 error
                await fetch('/api/stripe/sync', { method: 'POST' });
                // 3. Re-fetch profile after sync to get latest updates
                await fetchProfile();
             } catch (e) {
                console.error("Sync warning:", e);
             }
        };

        syncAndFetch();

        return () => {
            isCancelled = true;
        };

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
                // Paid Plan -> Redirect to Embedded Checkout
                window.location.href = `/checkout?priceId=${priceId}&planType=${planType}`;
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

    const handleCancelSubscription = async () => {
        setIsCancelling(true);
        try {
            const res = await fetch("/api/stripe/cancel", { method: "POST" });
            if (!res.ok) throw new Error("Error al cancelar");
            
            setCancelSuccess(true);
            // Reload after 2 seconds or let user close dialog
            setTimeout(() => {
                window.location.reload();
            }, 2000);

        } catch (err) {
            console.error(err);
            alert("No se pudo cancelar la suscripción. Intenta nuevamente.");
            setIsCancelling(false);
            setShowCancelDialog(false);
        }
    };

    const getActiveSubscription = () => {
        if (!user || !user.subscriptions || user.subscriptions.length === 0) return null;
        
        // Robust Sort (Matching Backend Logic)
        const sorted = [...user.subscriptions].sort((a: any, b: any) => {
            // 1. Plan Priority
            const priorityA = PLAN_PRIORITY[a.planType] || 0;
            const priorityB = PLAN_PRIORITY[b.planType] || 0;
            if (priorityA !== priorityB) return priorityB - priorityA;

            // 2. Status Priority
            const getStatusScore = (s: string) => {
                 if (s === 'active' || s === 'trialing') return 10;
                 if (s === 'incomplete') return 5;
                 return 0;
            };
            const scoreA = getStatusScore(a.status);
            const scoreB = getStatusScore(b.status);
            if (scoreA !== scoreB) return scoreB - scoreA;

            // 3. Date Priority
            const dateA = new Date(a.createdAt || 0).getTime();
            const dateB = new Date(b.createdAt || 0).getTime();
            return dateB - dateA;
        });

        return sorted[0]; // The winner
    };

    const getRelevantPlan = () => {
        if (!user) return undefined;
        const targetType = isMercaditoUser ? 'MERCADITO' : 'PROFESSIONAL';
        
        console.log('[getRelevantPlan] targetType:', targetType);
        console.log('[getRelevantPlan] user.subscriptions:', user.subscriptions);
        
        // Check for explicit active subscription of this type
        const explicitSub = user.subscriptions?.find(s => 
            (s.status === 'active' || s.status === 'trialing' || s.status === 'incomplete') && 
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

    const formatPlanName = (plan: string) => {
        const map: Record<string, string> = {
            'PROFESSIONAL_FREE': 'Profesional Gratuito',
            'PROFESSIONAL_BASIC': 'Profesional Básico',
            'PROFESSIONAL_PREMIUM': 'Profesional Premium',
            'MERCADITO_FREE': 'Mercadito Gratuito',
            'MERCADITO_BASIC': 'Mercadito Básico',
            'MERCADITO_PREMIUM': 'Mercadito Premium',
        };
        return map[plan] || plan.replace(/_/g, " ");
    };

    const formatStatus = (status: string) => {
        const map: Record<string, string> = {
            'active': 'Activo',
            'trialing': 'En Prueba',
            'past_due': 'Vencido',
            'canceled': 'Cancelado',
            'unpaid': 'Impago',
            'incomplete': 'Incompleto',
            'incomplete_expired': 'Expirado',
            'paused': 'Pausado',
        };
        return map[status] || status;
    };

    const activeSub = getActiveSubscription();
    const isPremium = activeSub?.planType.includes('PREMIUM');
    const basicPlanType = isMercaditoUser ? 'MERCADITO_BASIC' : 'PROFESSIONAL_BASIC';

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


            {/* ACTIVE PLAN DETAILS CARD */}
            {user && activeSub && (
                <div className="bg-card rounded-3xl border shadow-sm p-6 mb-8">
                    <h2 className="text-xl font-semibold mb-4">Tu Plan Actual</h2>
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                            <div className="text-lg font-bold text-primary uppercase tracking-wide">
                                {formatPlanName(activeSub.planType)}
                            </div>
                            
                            {/* STATUS DISPLAY - Shows formatted status with appropriate color */}
                            <div className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                                <span>Estado:</span>
                                <span className={`font-medium ${activeSub.status === 'active' || activeSub.status === 'trialing' ? 'text-green-600' : 'text-yellow-600'}`}>
                                    {formatStatus(activeSub.status)}
                                </span>
                                {(activeSub.status === 'incomplete' || (activeSub.status as string) === 'incomplete_expired') && (
                                    <Button 
                                        variant="ghost" 
                                        size="sm" 
                                        className="h-6 px-2 text-xs bg-muted hover:bg-muted/80 ml-2"
                                        onClick={async () => {
                                            const btn = document.getElementById('refresh-sub-btn');
                                            if(btn) btn.innerHTML = '...';
                                            await fetch('/api/stripe/force-sync', { method: 'POST' });
                                            window.location.reload();
                                        }}
                                    >
                                        <span id="refresh-sub-btn">Actualizar</span>
                                    </Button>
                                )}
                            </div>

                            {activeSub.status === 'trialing' && activeSub.currentPeriodEnd && (
                                <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                                    <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-medium text-sm mb-1">
                                        <span className="relative flex h-2 w-2">
                                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                          <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                        </span>
                                        Prueba Gratuita Activa
                                    </div>
                                    <div className="text-sm text-muted-foreground">
                                        <p>Te quedan <span className="font-bold text-foreground">{Math.ceil((new Date(activeSub.currentPeriodEnd).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} días</span> de prueba.</p>
                                        <p className="mt-1 text-xs opacity-90">El cobro iniciará el: <span className="font-semibold">{new Date(activeSub.currentPeriodEnd).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })}</span></p>
                                    </div>
                                </div>
                            )}
                            {activeSub.status !== 'trialing' && activeSub.currentPeriodEnd && (
                                <div className="text-sm text-muted-foreground mt-0.5">
                                    Vence el: {new Date(activeSub.currentPeriodEnd).toLocaleDateString()}
                                </div>
                            )}
                        </div>
                        
                        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                            {/* Downgrade/Cancel buttons */}
                            {(activeSub.status === 'active' || activeSub.status === 'trialing' || activeSub.status === 'incomplete') && (
                                <>
                                    {isPremium && (
                                        <Button 
                                            variant="outline"
                                            onClick={() => handlePlanSelect(basicPlanType)}
                                        >
                                            Cambiar a Básico
                                        </Button>
                                    )}

                                    <Button 
                                        variant="outline"
                                        className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300" 
                                        onClick={() => setShowCancelDialog(true)}
                                    >
                                        Cancelar Suscripción
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
            
            {/* CANCEL DIALOG */}
             {showCancelDialog && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-background rounded-xl max-w-md w-full p-6 shadow-xl">
                        {!cancelSuccess ? (
                            <>
                                <h3 className="text-lg font-bold text-red-600 mb-2">¿Estás seguro?</h3>
                                <p className="text-muted-foreground mb-4">
                                    Si cancelas ahora, mantendrás tus beneficios hasta el final del periodo actual. Después de eso, tu cuenta pasará al plan gratuito y perderás características exclusivas.
                                </p>
                                <div className="flex justify-end gap-3">
                                    <Button variant="ghost" onClick={() => setShowCancelDialog(false)} disabled={isCancelling}>
                                        Volver
                                    </Button>
                                    <Button variant="destructive" onClick={handleCancelSubscription} disabled={isCancelling}>
                                        {isCancelling ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                                        Sí, Cancelar
                                    </Button>
                                </div>
                            </>
                        ) : (
                            <div className="text-center py-4">
                                <div className="mx-auto w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                </div>
                                <h3 className="text-lg font-medium">Suscripción Cancelada</h3>
                                <p className="text-muted-foreground mt-2">Tu baja ha sido programada. La página se recargará...</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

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
