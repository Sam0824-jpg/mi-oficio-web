"use client";

import { useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useCheckout } from "@/hooks/useCheckout";
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import { CheckoutOrderSummary } from "@/components/checkout/CheckoutOrderSummary";
import { CheckoutHeader } from "@/components/checkout/CheckoutHeader";
import { CheckoutCouponField, type CouponMessage } from "@/components/checkout/CheckoutCouponField";
import { CheckoutPaymentPanel } from "@/components/checkout/CheckoutPaymentPanel";
import { CheckoutMissingPlan } from "@/components/checkout/CheckoutMissingPlan";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { CHECKOUT_APPEARANCE } from "@/components/checkout/appearance";
import { PLAN_INFO } from "@/components/checkout/plan-info";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

export default function CheckoutPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const priceId = searchParams.get('priceId');
    const planType = searchParams.get('planType');
    
    const {
        clientSecret,
        setClientSecret,
        flowType,
        setFlowType,
        errorMessage,
        isTrialEligible,
        subscriptionId,
        setSubscriptionId,
    } = useCheckout(priceId, planType);

    const [couponCode, setCouponCode] = useState('');
    const [couponMessage, setCouponMessage] = useState<CouponMessage | null>(null);
    const [isVerifyingCoupon, setIsVerifyingCoupon] = useState(false);

    const plan = planType ? PLAN_INFO[planType] : null;

    const handleApplyCoupon = async () => {
        if (!couponCode || !subscriptionId) return;
        setIsVerifyingCoupon(true);
        setCouponMessage(null);

        try {
            // 1. Verify Coupon
            const verifyRes = await fetch('/api/stripe/verify-coupon', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code: couponCode }),
            });
            const verifyData = await verifyRes.json();

            if (!verifyData.valid) {
                throw new Error(verifyData.message || "Cupón inválido");
            }

            // 2. Update Subscription
            const updateRes = await fetch('/api/stripe/update-subscription', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    subscriptionId: subscriptionId,
                    promotionCodeId: verifyData.promotionCodeId,
                    couponId: verifyData.couponId
                }),
            });
            const updateData = await updateRes.json();

            if (updateData.error) {
                throw new Error(updateData.error);
            }

            // Success
            setCouponMessage({ type: 'success', text: `¡Descuento aplicado! ${verifyData.discountLabel}` });
            
            // Update clientSecret if returned
            if (updateData.clientSecret) {
                setClientSecret(updateData.clientSecret);
                if (updateData.flowType) {
                    setFlowType(updateData.flowType);
                }
                if (updateData.newSubscriptionId) {
                    setSubscriptionId(updateData.newSubscriptionId);
                }
            }

        } catch (error: any) {
            console.error(error);
            setCouponMessage({ type: 'error', text: error.message || "Error al aplicar cupón" });
        } finally {
            setIsVerifyingCoupon(false);
        }
    };

    if (!priceId || !planType) {
        return <CheckoutMissingPlan onBack={() => router.back()} />;
    }

    return (
        <div className="min-h-screen w-full bg-gradient-to-br from-gray-50 via-white to-gray-100/80 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 flex flex-col">
            <CheckoutHeader onBack={() => router.back()} />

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
                                onApply={handleApplyCoupon}
                            />

                            <div className="bg-background rounded-2xl border border-border/60 shadow-sm p-5 md:p-6">
                                <Elements key={clientSecret} stripe={stripePromise} options={{ clientSecret, appearance: CHECKOUT_APPEARANCE }}>
                                    <CheckoutForm planType={planType} flowType={flowType} subscriptionId={subscriptionId} isTrialEligible={isTrialEligible} />
                                </Elements>
                            </div>
                        </CheckoutPaymentPanel>
                    </div>
                </div>
            </div>
        </div>
    )
}
