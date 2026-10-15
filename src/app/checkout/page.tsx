"use client";

import { useSearchParams, useRouter } from 'next/navigation';
import { useSession } from "next-auth/react";
import { useCheckout } from "@/hooks/useCheckout";
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import { CheckoutOrderSummary } from "@/components/checkout/CheckoutOrderSummary";
import { CheckoutHeader } from "@/components/checkout/CheckoutHeader";
import { CheckoutCouponField } from "@/components/checkout/CheckoutCouponField";
import { CheckoutPaymentPanel } from "@/components/checkout/CheckoutPaymentPanel";
import { CheckoutMissingPlan } from "@/components/checkout/CheckoutMissingPlan";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { CHECKOUT_APPEARANCE } from "@/components/checkout/appearance";
import { PLAN_INFO } from "@/components/checkout/plan-info";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

export default function CheckoutPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { data: session } = useSession();
    const priceId = searchParams.get('priceId');
    const planType = searchParams.get('planType');
    const returnToApp = searchParams.get('client') === 'app';
    
    const {
        clientSecret,
        flowType,
        errorMessage,
        cardError,
        retryAfterCardFailure,
        isTrialEligible,
        subscriptionId,
        couponCode,
        setCouponCode,
        couponMessage,
        isVerifyingCoupon,
        applyCoupon,
    } = useCheckout(priceId, planType);

    const goBack = () => {
        const incomplete = (session?.user as { onboardingComplete?: boolean } | undefined)?.onboardingComplete === false;
        if (incomplete) router.push("/register");
        else router.back();
    };

    const plan = planType ? PLAN_INFO[planType] : null;

    if (!priceId || !planType) {
        return <CheckoutMissingPlan onBack={goBack} />;
    }

    return (
        <div className="min-h-screen w-full bg-gradient-to-br from-gray-50 via-white to-gray-100/80 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 flex flex-col">
            <CheckoutHeader onBack={goBack} />

            <div className="flex-1 flex flex-col lg:flex-row">
                <CheckoutOrderSummary
                    plan={plan}
                    planType={planType}
                    isTrialEligible={isTrialEligible}
                />

                {/* RIGHT: Payment Form */}
                <div className="flex-1 flex flex-col items-center justify-start p-6 md:p-8 lg:p-10">
                    <div className="w-full max-w-lg">
                        
                        <CheckoutPaymentPanel
                            errorMessage={errorMessage}
                            ready={!!clientSecret}
                            onRetry={() => window.location.reload()}
                        >
                            <CheckoutCouponField
                                couponCode={couponCode}
                                couponMessage={couponMessage}
                                isVerifying={isVerifyingCoupon}
                                onCodeChange={setCouponCode}
                                onApply={applyCoupon}
                            />

                            {cardError && (
                                <div className="text-red-600 dark:text-red-400 text-sm mb-4 text-center bg-red-50 dark:bg-red-950/30 p-3 rounded-xl border border-red-200 dark:border-red-800/50">
                                    {cardError} Puedes intentar de nuevo con la misma tarjeta cuando tenga fondos.
                                </div>
                            )}

                            <div className="bg-background rounded-2xl border border-border/60 shadow-sm p-5 md:p-6">
                                <Elements key={clientSecret} stripe={stripePromise} options={{ clientSecret, appearance: CHECKOUT_APPEARANCE }}>
                                    <CheckoutForm
                                        planType={planType}
                                        flowType={flowType}
                                        subscriptionId={subscriptionId}
                                        isTrialEligible={isTrialEligible}
                                        onPaymentFailed={retryAfterCardFailure}
                                        returnToApp={returnToApp}
                                    />
                                </Elements>
                            </div>
                        </CheckoutPaymentPanel>
                    </div>
                </div>
            </div>
        </div>
    )
}
