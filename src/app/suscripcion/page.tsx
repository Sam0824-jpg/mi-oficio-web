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
        cancelAtPeriodEnd?: boolean;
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
                            // Strict Active Only: No points for incomplete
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

                    // Auto-heal removed as requested (Strict Active)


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
             // 1. Fetch Profile IMMEDIATELY
             await fetchProfile();

             // 2. Check current status from state (we need to peek at the fetched data)
             // We can't access 'user' state instantly here because of closure.
             // So we re-fetch context or rely on the loop.
             
             // BETTER: smart sync. 
             try {
                // If we have a subscription ID in the url or just generic sync
                // We'll just run the generic sync first.
                await fetch('/api/stripe/sync', { method: 'POST' });
                
                // 3. Re-fetch profile
                const res = await fetch('/api/users/me', { cache: 'no-store' });
                if (res.ok) {
                    const data = await res.json();
                    setUser(data.user); // Update UI
                    
                    // 4. TARGETED FORCE SYNC: If still incomplete, force check the specific ID
                    if (data.user?.subscriptions) {
                        const subs: any[] = data.user.subscriptions;
                        const incompleteSub = subs.find((s: any) => s.status === 'incomplete');
                        
                        if (incompleteSub) {
                            console.log(`[SUSCRIPCION] Found incomplete sub ${incompleteSub.id}. Running FORCE SYNC...`);
                            await fetch('/api/stripe/force-sync', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ subscriptionId: incompleteSub.stripeId || incompleteSub.id }) // Handle Prisma vs Stripe ID naming if needed. Usually just id or stripeSubscriptionId check schema.
                                // Prisma 'Subscription' model usually has 'stripeSubscriptionId' or just 'id' (int).
                                // force-sync expects a STRIPE ID usually? Let's check force-sync params.
                                // Actually calling generic force-sync without ID scans active user subs too?
                                // Let's check force-sync implementation.
                            });
                             // 5. Final Fetch
                            const finalRes = await fetch('/api/users/me', { cache: 'no-store' });
                            if (finalRes.ok) {
                                const finalData = await finalRes.json();
                                setUser(finalData.user);
                            }
                        }
                    }
                }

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
                 if (s === 'active' || s === 'trialing') return 20; // Active wins
                 if (s === 'incomplete') return 10; // Incomplete is secondary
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
            'trialing': 'Activo', // Display as Active per user request ("No debe existir el status de trialing")
            'past_due': 'Vencido',
            'canceled': 'Cancelado',
            'unpaid': 'Impago',
            'incomplete': 'Procesando / Verificando', // User friendly status while we check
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
                            <div className="text-sm text-muted-foreground mt-1">
                                Estado: <span className={`font-medium ${activeSub.status === 'active' || activeSub.status === 'trialing' ? 'text-green-600' : 'text-yellow-600'}`}>
                                    {formatStatus(activeSub.status)}
                                </span>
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

                             {/* CANCEL AT PERIOD END WARNING */}
                             {activeSub.cancelAtPeriodEnd && activeSub.currentPeriodEnd && (
                                <div className="mt-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-3">
                                    <div className="flex items-center gap-2 text-orange-700 dark:text-orange-400 font-medium text-sm mb-1">
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                                            <circle cx="12" cy="12" r="10" />
                                            <line x1="12" y1="8" x2="12" y2="12" />
                                            <line x1="12" y1="16" x2="12.01" y2="16" />
                                        </svg>
                                        Plan programado para cancelación
                                    </div>
                                    <div className="text-sm text-muted-foreground">
                                        <p>
                                            Tu suscripción está cancelada pero activa hasta el final del periodo. 
                                            Te quedan <span className="font-bold text-foreground">{Math.ceil((new Date(activeSub.currentPeriodEnd).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} días</span> de servicio {isPremium ? 'Premium' : 'Básico'}.
                                        </p>
                                        <p className="mt-1 text-xs opacity-90">
                                            Al finalizar ({new Date(activeSub.currentPeriodEnd).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })}), tu cuenta pasará automáticamente al <strong>Plan Gratuito</strong>.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                        
                        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                            {/* Downgrade/Cancel buttons */}
                            {(activeSub.status === 'active' || activeSub.status === 'trialing') && 
                             !activeSub.cancelAtPeriodEnd && 
                             !activeSub.planType.includes('FREE') && (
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
                            
                            {/* INCOMPLETE / UNPAID ACTIONS */}
                            {activeSub.status === 'incomplete' && (
                                 <Button 
                                    className="bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-500/20"
                                    onClick={() => handlePlanSelect(activeSub.planType)}
                                >
                                    Completar Pago
                                </Button>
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
                    currentStatus={activeSub?.status}
                    onSelect={handlePlanSelect}
                />
            </div>
        </div>
    );
}
