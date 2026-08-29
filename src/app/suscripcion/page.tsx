"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SubscriptionPlans } from "@/components/SubscriptionPlans";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, CreditCard } from "lucide-react";
import { CancelSubscriptionDialog } from "@/components/suscripcion/CancelSubscriptionDialog";
import { CurrentPlanCard } from "@/components/suscripcion/CurrentPlanCard";
import { getActiveSubscription, getRelevantPlan } from "@/components/suscripcion/plan-helpers";
import { hasTrialOrBillingHistory } from "@/lib/trial";
import { useSuscripcion } from "@/hooks/useSuscripcion";
import { toast } from "@/lib/toast";

export default function SubscriptionPage() {
    const router = useRouter();
    const { loading, setLoading, user, error } = useSuscripcion();

    const [isCancelling, setIsCancelling] = useState(false);
    const [showCancelDialog, setShowCancelDialog] = useState(false);
    const [cancelSuccess, setCancelSuccess] = useState(false);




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
            toast.error("Hubo un error al seleccionar el plan.");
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
            toast.error("No se pudo cancelar la suscripción. Intenta nuevamente.");
            setIsCancelling(false);
            setShowCancelDialog(false);
        }
    };

    const activeSub = getActiveSubscription(user.subscriptions);
    const relevantPlan = getRelevantPlan(user.subscriptions);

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


            {user && activeSub && (
                <CurrentPlanCard
                    activeSub={activeSub}
                    onSelectPlan={handlePlanSelect}
                    onRequestCancel={() => setShowCancelDialog(true)}
                />
            )}

            <CancelSubscriptionDialog
                open={showCancelDialog}
                cancelSuccess={cancelSuccess}
                isCancelling={isCancelling}
                onClose={() => setShowCancelDialog(false)}
                onConfirm={handleCancelSubscription}
            />

            <div className="bg-card rounded-3xl border shadow-sm p-6 md:p-8">
                {(() => {
                    // Misma regla que aplica el servidor en /api/stripe/checkout,
                    // para que el badge de prueba no prometa algo que Stripe no dará.
                    const isTrialEligible = !hasTrialOrBillingHistory(user?.subscriptions);
                    
                    return (
                        <SubscriptionPlans 
                            type="PROFESSIONAL"
                            currentPlan={relevantPlan}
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
