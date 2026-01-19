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
                    // Priority 1: Active Subscription Type
                    // Filter active subs first
                    const activeSubs = (data.user?.subscriptions || []).filter((s: any) => 
                        s.status === 'active' || s.status === 'trialing'
                    );

                    // Sort by Priority (High to Low), then by Date (New to Old) as tiebreaker
                    activeSubs.sort((a: any, b: any) => {
                        const priorityA = PLAN_PRIORITY[a.planType] || 0;
                        const priorityB = PLAN_PRIORITY[b.planType] || 0;
                        if (priorityB !== priorityA) return priorityB - priorityA;
                        
                        // Tiebreaker: createdAt
                        const dateA = new Date(a.createdAt || 0).getTime();
                        const dateB = new Date(b.createdAt || 0).getTime();
                        return dateB - dateA;
                    });

                    // Pick the top one
                    const activeSub = activeSubs[0];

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

        const syncAndFetch = async () => {
             // 1. Kick off sync (Silent POST)
             try {
                // We use POST now to avoid 405 error
                await fetch('/api/stripe/sync', { method: 'POST' });
             } catch (e) {
                console.error("Sync warning:", e);
             }

             // 2. Fetch Profile immediately
            await fetchProfile();
            
            // 3. Optional: Re-fetch after 2 seconds
            setTimeout(() => {
                fetchProfile();
            }, 2000);
        };

        syncAndFetch();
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
        
        // Prioritize active/trialing
        // FIX: Do not return 'incomplete' here as it confuses the user ("Tu Plan Actual")
        const active = user.subscriptions.find(s => s.status === 'active' || s.status === 'trialing');
        if (active) return active;

        // Fallback to most recent (even if canceled/incomplete) for display context
        const sorted = [...user.subscriptions].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        // Return first one, or null if none useful
        const fallbackPlan = sorted[0];
        
        // Don't show "Free" subscription record if we want to show "No Active Plan" state, 
        // unless you want to explicitly show "Your plan is Free". 
        // Given the UI design: "Tu Plan Actual", showing "Profesional Gratuito" is fine.
        return fallbackPlan;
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
                            
                            {/* STATUS DISPLAY */}
                            {activeSub.status === 'incomplete' ? (
                                <div className="mt-2 text-sm">
                                    <span className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-500 px-2 py-1 rounded-md font-medium border border-yellow-200 dark:border-yellow-800 flex items-center gap-2 w-fit">
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                        Confirmando Pago...
                                    </span>
                                    <p className="text-muted-foreground text-xs mt-2 max-w-sm">
                                        Stripe está procesando tu pago. Esto puede tomar unos segundos. Si ya pagaste, presiona "Verificar Estado".
                                    </p>
                                </div>
                            ) : (
                                <div className="text-sm text-muted-foreground mt-1">
                                    Estado: <span className="font-medium text-foreground">{formatStatus(activeSub.status)}</span>
                                </div>
                            )}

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
                            {activeSub.status !== 'trialing' && activeSub.status !== 'incomplete' && activeSub.currentPeriodEnd && (
                                <div className="text-sm text-muted-foreground mt-0.5">
                                    Vence el: {new Date(activeSub.currentPeriodEnd).toLocaleDateString()}
                                </div>
                            )}
                        </div>
                        
                        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                            {/* Manual Sync Button for Incomplete status */}
                            {activeSub.status === 'incomplete' && (
                                <Button 
                                    onClick={async () => {
                                        setLoading(true);
                                        try {
                                            const res = await fetch('/api/stripe/sync', { method: 'POST' });
                                            const data = await res.json();
                                            
                                            console.log('[MANUAL_SYNC] Result:', data);

                                            if (data.status === 'incomplete') {
                                                let msg = "Stripe indica que el pago aún no se ha completado.";
                                                if (data.paymentStatus === 'requires_action') {
                                                    msg += " Es posible que debas autorizar el pago en tu banco.";
                                                } else if (data.paymentStatus === 'requires_payment_method') {
                                                    msg += " Hubo un problema con tu tarjeta. Por favor intenta pagar nuevamente.";
                                                } else {
                                                    msg += ` (Estado: ${data.paymentStatus || 'desconocido'})\n[Debug: ${data.debugReason || 'N/A'}]`;
                                                }
                                                alert(msg);
                                            } else if (data.status === 'active' || data.status === 'trialing') {
                                                // Success!
                                                window.location.reload();
                                            } else {
                                                window.location.reload();
                                            }
                                        } catch (e) {
                                            console.error(e);
                                            alert("Error al verificar estado.");
                                        } finally {
                                            setLoading(false);
                                        }
                                    }}
                                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                                >
                                    Verificar Estado
                                </Button>
                            )}

                            {/* Downgrade/Cancel buttons (only show if active/trialing to avoid confusion during processing) */}
                            {(activeSub.status === 'active' || activeSub.status === 'trialing') && (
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
