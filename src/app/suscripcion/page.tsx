"use client";

import { useRouter } from "next/navigation";
import { SubscriptionPlans } from "@/components/SubscriptionPlans";
import { CancelSubscriptionDialog } from "@/components/suscripcion/CancelSubscriptionDialog";
import { CurrentPlanCard } from "@/components/suscripcion/CurrentPlanCard";
import { SuscripcionHeader } from "@/components/suscripcion/SuscripcionHeader";
import { SuscripcionError, SuscripcionLoading } from "@/components/suscripcion/SuscripcionStatusView";
import { getActiveSubscription, getRelevantPlan } from "@/components/suscripcion/plan-helpers";
import { hasTrialOrBillingHistory } from "@/lib/trial";
import { useSuscripcion } from "@/hooks/useSuscripcion";

export default function SubscriptionPage() {
    const router = useRouter();
    const {
        loading,
        user,
        error,
        isCancelling,
        showCancelDialog,
        cancelSuccess,
        selectPlan,
        cancelSubscription,
        requestCancel,
        closeCancelDialog,
    } = useSuscripcion();

    if (loading) {
        return <SuscripcionLoading />;
    }

    if (error) {
        return <SuscripcionError error={error} onRetry={() => window.location.reload()} />;
    }

    if (!user) {
        return null;
    }

    const activeSub = getActiveSubscription(user.subscriptions);
    const relevantPlan = getRelevantPlan(user.subscriptions);
    const isTrialEligible = !hasTrialOrBillingHistory(user.subscriptions);

    return (
        <div className="container mx-auto py-8 px-4 max-w-5xl">
            <SuscripcionHeader onBack={() => router.back()} />

            {activeSub && (
                <CurrentPlanCard
                    activeSub={activeSub}
                    onSelectPlan={selectPlan}
                    onRequestCancel={requestCancel}
                />
            )}

            <CancelSubscriptionDialog
                open={showCancelDialog}
                cancelSuccess={cancelSuccess}
                isCancelling={isCancelling}
                onClose={closeCancelDialog}
                onConfirm={cancelSubscription}
            />

            <div className="bg-card rounded-3xl border shadow-sm p-6 md:p-8">
                <SubscriptionPlans
                    type="PROFESSIONAL"
                    currentPlan={relevantPlan}
                    currentStatus={activeSub?.status}
                    onSelect={selectPlan}
                    isTrialEligible={isTrialEligible}
                />
            </div>
        </div>
    );
}
