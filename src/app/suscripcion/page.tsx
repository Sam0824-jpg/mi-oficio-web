"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SubscriptionPlans } from "@/components/SubscriptionPlans";
import { CancelSubscriptionDialog } from "@/components/suscripcion/CancelSubscriptionDialog";
import { CurrentPlanCard } from "@/components/suscripcion/CurrentPlanCard";
import { SuscripcionHeader } from "@/components/suscripcion/SuscripcionHeader";
import { SuscripcionError, SuscripcionLoading } from "@/components/suscripcion/SuscripcionStatusView";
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
        return <SuscripcionLoading />;
    }

    if (error) {
        return <SuscripcionError error={error} onRetry={() => window.location.reload()} />;
    }

    if (!user) {
        return null;
    }

    const handlePlanSelect = async (planType: string) => {
        setLoading(true);
        try {
            const planPriceMap: Record<string, string | undefined> = {
                "PROFESSIONAL_BASIC": process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC,
                "PROFESSIONAL_PREMIUM": process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM,
            };

            const priceId = planPriceMap[planType];

            if (priceId) {
                window.location.href = `/checkout?priceId=${priceId}&planType=${planType}`;
            } else {
                const res = await fetch("/api/users/upgrade", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ planType })
                });

                if (!res.ok) throw new Error("Error al actualizar plan");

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
    const isTrialEligible = !hasTrialOrBillingHistory(user.subscriptions);

    return (
        <div className="container mx-auto py-8 px-4 max-w-5xl">
            <SuscripcionHeader onBack={() => router.back()} />

            {activeSub && (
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
                <SubscriptionPlans
                    type="PROFESSIONAL"
                    currentPlan={relevantPlan}
                    currentStatus={activeSub?.status}
                    onSelect={handlePlanSelect}
                    isTrialEligible={isTrialEligible}
                />
            </div>
        </div>
    );
}
