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
        status: 'active' | 'inactive' | 'cancelled' | 'canceled' | 'trialing' | 'incomplete' | 'past_due' | 'unpaid';
        currentPeriodEnd?: string;
        createdAt?: string;
        cancelAtPeriodEnd?: boolean;
        graceDeadline?: string | null;
        graceNotified?: boolean;
    }[];
}

export default function SubscriptionPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<UserProfile | null>(null);
    const [error, setError] = useState("");

    // Cancellation State
    const [isCancelling, setIsCancelling] = useState(false);
    const [showCancelDialog, setShowCancelDialog] = useState(false);
    const [cancelSuccess, setCancelSuccess] = useState(false);


    useEffect(() => {
        let isMounted = true;

        // Carga el perfil desde la BD y actualiza el estado.
        const fetchProfile = async (): Promise<any> => {
            const res = await fetch('/api/users/me', { cache: 'no-store' });
            if (!res.ok) {
                if (res.status === 401 || res.status === 404) {
                    router.push('/login');
                    return null;
                }
                throw new Error("No se pudo cargar la información de suscripción.");
            }
            const data = await res.json();
            return data;
        };

        const init = async () => {
            try {
                // 1. Fetch inmediato para mostrar la UI rápido
                const data = await fetchProfile();
                if (!data || !isMounted) return;

                // Detectar parámetro de éxito de pago en la URL
                const params = new URLSearchParams(window.location.search);
                const isOptimisticSuccess = params.get('success') === 'true';
                const optimisticPlanType = params.get('planType');

                let userData = data.user;

                // OPTIMISTIC OVERRIDE: Si hay ?success=true, forzar status 'active' en la UI
                // mientras el webhook termina de procesar.
                if (isOptimisticSuccess && optimisticPlanType && userData?.subscriptions) {
                    const subs = userData.subscriptions as any[];
                    const top = subs[0];
                    userData = {
                        ...userData,
                        subscriptions: [{
                            ...(top || {}),
                            id: top?.id || 0,
                            planType: optimisticPlanType,
                            status: 'active',
                            currentPeriodEnd: top?.currentPeriodEnd || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                            createdAt: top?.createdAt || new Date().toISOString(),
                            cancelAtPeriodEnd: false,
                        }]
                    };
                }

                if (isMounted) {
                    setUser(userData);
                    setLoading(false);
                }

                // 2. FIX #9: Solo hacer sync con Stripe si es necesario:
                //    a) Viene de un pago exitoso (?success=true), O
                //    b) La suscripción está en estado 'incomplete' (pago pendiente)
                const needsSync = isOptimisticSuccess ||
                    data.user?.subscriptions?.some((s: any) => s.status === 'incomplete');

                if (needsSync) {
                    console.log('[SUSCRIPCION] Syncing with Stripe (needed)...');
                    try {
                        await fetch('/api/stripe/sync', { method: 'POST' });

                        const refreshed = await fetchProfile();
                        if (!refreshed || !isMounted) return;

                        // Si sigue incomplete, intentar force-sync
                        const stillIncomplete = refreshed.user?.subscriptions?.some(
                            (s: any) => s.status === 'incomplete'
                        );
                        if (stillIncomplete) {
                            console.log('[SUSCRIPCION] Still incomplete, running force-sync...');
                            await fetch('/api/stripe/force-sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
                            const final = await fetchProfile();
                            if (final && isMounted) setUser(final.user);
                        } else {
                            if (isMounted) setUser(refreshed.user);
                        }
                    } catch (syncErr) {
                        console.warn('[SUSCRIPCION] Sync warning:', syncErr);
                    }
                }

            } catch (err: any) {
                console.error(err);
                if (isMounted) {
                    setError(err.message || "Error de conexión.");
                    setLoading(false);
                }
            }
        };

        init();

        return () => {
            isMounted = false;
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
        
        const now = new Date();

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

        const top = sorted[0];
        if (!top) return null;

        // Si la suscripción dice "active" pero currentPeriodEnd ya pasó,
        // se considera con pago atrasado aunque la BD no se haya sincronizado todavía.
        if (
            top.status === 'active' &&
            top.currentPeriodEnd &&
            new Date(top.currentPeriodEnd) < now
        ) {
            return { ...top, status: 'past_due' as const };
        }

        // Si la prueba gratuita (trialing) ya terminó, mostrar mensaje específico,
        // NO "Vencido" ya que lo que terminó fue la prueba, no un plan pagado.
        if (
            top.status === 'trialing' &&
            top.currentPeriodEnd &&
            new Date(top.currentPeriodEnd) < now
        ) {
            return { ...top, status: 'trial_ended' as any };
        }

        return top;
    };

    const getRelevantPlan = () => {
        if (!user) return undefined;

        const PAID_STATUSES = ['active', 'trialing', 'incomplete', 'past_due', 'canceled', 'cancelled', 'unpaid'];

        const paidSub = user.subscriptions?.find(s =>
            PAID_STATUSES.includes(s.status) &&
            s.planType.includes('PROFESSIONAL') &&
            !s.planType.includes('FREE')
        );

        if (paidSub) {
            return paidSub.planType;
        }

        return 'PROFESSIONAL_FREE';
    };

    const formatPlanName = (plan: string) => {
        const map: Record<string, string> = {
            'PROFESSIONAL_FREE': 'Profesional Gratuito',
            'PROFESSIONAL_BASIC': 'Profesional Básico',
            'PROFESSIONAL_PREMIUM': 'Profesional Premium',
            'MERCADITO_FREE': 'Mercadito Gratuito',
            'MERCADITO_BASIC': 'Mercadito Gratuito',   // Deprecated
            'MERCADITO_PLUS': 'Mercadito Plus',
            'MERCADITO_PREMIUM': 'Mercadito Plus',      // Deprecated
        };
        return map[plan] || plan.replace(/_/g, " ");
    };

    const formatStatus = (status: string) => {
        const map: Record<string, string> = {
            'active': 'Activo',
            'trialing': 'En Prueba Gratuita',
            'trial_ended': 'Prueba Gratuita Terminada',
            'past_due': 'Pago Fallido',
            'canceled': 'Cancelado',
            'cancelled': 'Cancelado',
            'unpaid': 'Pago Pendiente',
            'incomplete': 'Pago Pendiente',
            'incomplete_expired': 'Expirado',
            'paused': 'Pausado',
        };
        return map[status] || status;
    };

    const activeSub = getActiveSubscription();
    const isPremium = activeSub?.planType.includes('PREMIUM');
    const basicPlanType = 'PROFESSIONAL_BASIC';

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
                                Estado: <span className={`font-medium ${
                                    activeSub.status === 'active'
                                        ? 'text-green-600'
                                        : activeSub.status === 'trialing'
                                            ? 'text-blue-600'
                                            : (activeSub as any).status === 'trial_ended'
                                                ? 'text-amber-600'
                                                : activeSub.status === 'past_due' || activeSub.status === 'cancelled' || activeSub.status === 'canceled' || activeSub.status === 'unpaid' || activeSub.status === 'incomplete'
                                                    ? 'text-orange-600'
                                                    : 'text-yellow-600'
                                }`}>
                                    {formatStatus((activeSub as any).status)}
                                </span>
                            </div>

                            {/* PRUEBA GRATUITA ACTIVA */}
                            {activeSub.status === 'trialing' && activeSub.currentPeriodEnd && (
                                <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                                    <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-medium text-sm mb-1">
                                        <span className="relative flex h-2 w-2">
                                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                          <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                        </span>
                                        Prueba Gratuita Activa (7 días)
                                    </div>
                                    <div className="text-sm text-muted-foreground">
                                        <p>Te quedan <span className="font-bold text-foreground">{Math.ceil((new Date(activeSub.currentPeriodEnd).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} días</span> de prueba gratuita.</p>
                                        <p className="mt-1 text-xs opacity-90">El primer cobro iniciará el: <span className="font-semibold">{new Date(activeSub.currentPeriodEnd).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })}</span></p>
                                    </div>
                                </div>
                            )}

                            {/* PRUEBA GRATUITA TERMINADA */}
                            {(activeSub as any).status === 'trial_ended' && (
                                <div className="mt-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
                                    <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-medium text-sm mb-1">
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0">
                                            <circle cx="12" cy="12" r="10" />
                                            <line x1="12" y1="8" x2="12" y2="12" />
                                            <line x1="12" y1="16" x2="12.01" y2="16" />
                                        </svg>
                                        Tu prueba gratuita de 7 días ha terminado
                                    </div>
                                    <div className="text-sm text-muted-foreground">
                                        <p>Para seguir usando los beneficios del plan, suscríbete ahora. Tus datos están seguros y listos.</p>
                                    </div>
                                </div>
                            )}

                            {/* PAGO FALLIDO - Banner prominente */}
                            {(activeSub.status === 'past_due' || activeSub.status === 'incomplete') && (
                                <div className="mt-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-300 dark:border-orange-700 rounded-lg p-4">
                                    <div className="flex items-start gap-2">
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5">
                                            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                                            <line x1="12" y1="9" x2="12" y2="13"/>
                                            <line x1="12" y1="17" x2="12.01" y2="17"/>
                                        </svg>
                                        <div className="flex-1">
                                            <p className="font-semibold text-orange-800 dark:text-orange-300 text-sm">⚠️ Tu pago no pudo procesarse</p>
                                            <div className="mt-2 space-y-1 text-sm text-orange-700 dark:text-orange-400">
                                                <p>🔄 <span className="font-medium">Reintentos automáticos:</span> el sistema intentará cobrar de nuevo <span className="font-bold">mañana</span> y si falla, <span className="font-bold">4 días después del fallo original</span>.</p>
                                                {activeSub.graceDeadline && (
                                                    <p>📅 <span className="font-medium">Fecha límite:</span> <span className="font-bold">{new Date(activeSub.graceDeadline).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}</span></p>
                                                )}
                                            </div>
                                            <div className="mt-3 p-2 bg-orange-100 dark:bg-orange-900/30 rounded-md text-xs text-orange-700 dark:text-orange-400">
                                                <p className="font-semibold">Mientras no se procese el pago:</p>
                                                <ul className="mt-1 list-disc list-inside space-y-0.5">
                                                    <li>Tu cuenta tendrá las restricciones del Plan Gratuito</li>
                                                    <li>Tus datos, fotos y reseñas están <strong>seguros y conservados</strong></li>
                                                    <li>Si el pago se acredita, todos tus beneficios se recuperan automáticamente</li>
                                                    <li>Si fallan todos los intentos, la cuenta pasará al Plan Gratuito permanentemente</li>
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* FECHA DE VENCIMIENTO (solo para planes activos normales) */}
                            {activeSub.status === 'active' && !activeSub.cancelAtPeriodEnd && activeSub.currentPeriodEnd && (
                                <div className="text-sm text-muted-foreground mt-0.5">
                                    Se renueva el: {new Date(activeSub.currentPeriodEnd).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}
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

                            {/* TRIAL ENDED - CTA to subscribe */}
                            {(activeSub as any).status === 'trial_ended' && (
                                <Button
                                    className="bg-primary hover:bg-primary/90 text-primary-foreground"
                                    onClick={() => handlePlanSelect(activeSub.planType)}
                                >
                                    Suscribirme ahora
                                </Button>
                            )}
                            
                            {/* PAGO FALLIDO / PENDIENTE ACTIONS */}
                            {(activeSub.status === 'incomplete' || activeSub.status === 'past_due') && (
                                 <Button 
                                    className="bg-orange-600 hover:bg-orange-700 text-white shadow-lg shadow-orange-500/20"
                                    onClick={() => handlePlanSelect(activeSub.planType)}
                                >
                                    Actualizar método de pago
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
                {(() => {
                    const hasPriorValidSubscription = user?.subscriptions?.some(s => 
                        ['active', 'trialing', 'past_due', 'unpaid', 'canceled', 'cancelled'].includes(s.status) &&
                        !['PROFESSIONAL_FREE', 'MERCADITO_FREE'].includes(s.planType)
                    );
                    const isTrialEligible = !hasPriorValidSubscription;
                    
                    return (
                        <SubscriptionPlans 
                            type="PROFESSIONAL"
                            currentPlan={getRelevantPlan()}
                            currentStatus={activeSub?.status}
                            onSelect={handlePlanSelect}
                            isTrialEligible={isTrialEligible}
                        />
                    );
                })()}
            </div>

        </div>
    );
}
