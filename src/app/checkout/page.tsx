"use client";

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import { Loader2, ArrowLeft, ShieldCheck, Check, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import Link from "next/link";

// Make sure to call loadStripe outside of a component’s render to avoid
// recreating the Stripe object on every render.
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

function CheckoutForm({ planType, flowType, subscriptionId, isTrialEligible }: { planType: string | null, flowType: 'payment' | 'setup', subscriptionId: string | null, isTrialEligible: boolean }) {
    const stripe = useStripe();
    const elements = useElements();
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!stripe || !elements) {
            return;
        }

        setIsLoading(true);

        let error;
        
        if (flowType === 'setup') {
             const result = await stripe.confirmSetup({
                elements,
                redirect: "if_required",
                confirmParams: {
                    return_url: `${window.location.origin}/return${planType ? `?planType=${planType}` : ''}`,
                },
            });
            error = result.error;
        } else {
            const result = await stripe.confirmPayment({
                elements,
                redirect: "if_required",
                confirmParams: {
                    return_url: `${window.location.origin}/return${planType ? `?planType=${planType}` : ''}`,
                },
            });
            error = result.error;
        }

        if (error) {
            if (error.type === "card_error" || error.type === "validation_error") {
                if (error.code === 'insufficient_funds') {
                    setMessage("Tu banco requiere saldo para una retención temporal de verificación (se liberará en unos días). Por favor recarga o usa otra tarjeta.");
                } else {
                    setMessage(error.message || "Ocurrió un error.");
                }
            } else {
                setMessage("Ocurrió un error inesperado.");
            }
            setIsLoading(false);
        } else {
             // Success! If Stripe didn't redirect automatically, we do it manually.
             
             // NEW: If we just finished a SETUP, we must ensure the subscription invoice is paid now.
             if (flowType === 'setup' && !message) {
                 try {
                     setMessage("Finalizando suscripción...");
                     
                     if (subscriptionId) {
                         const res = await fetch('/api/stripe/finalize-setup', {
                             method: 'POST',
                             headers: { 'Content-Type': 'application/json' },
                             body: JSON.stringify({ subscriptionId })
                         });
                         const data = await res.json();
                         
                         // HANDLE 3DS SCA
                         if (data.requiresAction && data.clientSecret) {
                             const { error: confirmError, paymentIntent } = await stripe.confirmCardPayment(data.clientSecret);
                             if (confirmError) {
                                  console.error("3DS failed", confirmError);
                                  setMessage(confirmError.message || "La autenticación del pago falló.");
                                  setIsLoading(false);
                                  return;
                             }
                             if (paymentIntent && paymentIntent.status === 'succeeded') {
                                 // Success!
                             } else {
                                  setMessage("El pago no se pudo completar.");
                                  setIsLoading(false);
                                  return;
                             }
                         } else if (!res.ok || (data.status !== 'paid' && data.status !== 'trialing' && data.status !== 'active')) {
                             // CRITICAL: If payment failed despite setup success, BLOCK.
                             console.error("Payment failed after setup:", data);
                             setMessage("Error: La tarjeta fue guardada pero el cobro falló. Por favor intenta con otra tarjeta o contacta a tu banco.");
                             setIsLoading(false);
                             return; // STOP execution. Do not redirect.
                         }
                     }
                 } catch (e) {
                     console.error("Finalize error", e);
                     setMessage("Error al procesar el cobro final. Por favor verifica tu banca.");
                     setIsLoading(false);
                     return;
                 }
             }

             const returnUrl = `${window.location.origin}/return${planType ? `?planType=${planType}` : ''}`;
             window.location.href = returnUrl;
        }
    };

    return (
        <form onSubmit={handleSubmit} className="w-full">
            <PaymentElement 
                options={{
                    layout: "tabs",
                }} 
            />
            {message && <div className="text-red-500 text-sm mt-4 text-center bg-red-50 p-2 rounded-lg">{message}</div>}
            
            <div className="flex items-start space-x-2 mt-6">
                <Checkbox 
                    id="terms" 
                    checked={termsAccepted} 
                    onCheckedChange={(checked) => setTermsAccepted(checked === true)} 
                />
                <div className="grid gap-1.5 leading-none">
                    <label
                        htmlFor="terms"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-muted-foreground"
                    >
                        He leído y acepto los <Link href="/terms" className="underline hover:text-primary transition-colors" target="_blank">Términos y Condiciones</Link> y la <Link href="/privacy" className="underline hover:text-primary transition-colors" target="_blank">Política de Privacidad</Link>.
                    </label>
                </div>
            </div>

            <Button 
                disabled={isLoading || !stripe || !elements || !termsAccepted} 
                className="w-full mt-6 bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-200 rounded-xl h-12 font-medium text-base shadow-lg shadow-black/5 transaction-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {isLoading ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Procesando...
                    </>
                ) : (
                    (isTrialEligible && (planType === 'PROFESSIONAL_BASIC' || planType === 'MERCADITO_BASIC')) ? "Iniciar Prueba Gratis" : "Suscribirse"
                )}
            </Button>
        </form>
    );
}

export default function CheckoutPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const priceId = searchParams.get('priceId');
    const planType = searchParams.get('planType');
    
    const [clientSecret, setClientSecret] = useState('');
    const [flowType, setFlowType] = useState<'payment' | 'setup'>('payment');
    const [errorMessage, setErrorMessage] = useState('');
    
    // Coupon State
    const [isTrialEligible, setIsTrialEligible] = useState(false);
    
    // Coupon State
    const [subscriptionId, setSubscriptionId] = useState<string | null>(null);
    const [couponCode, setCouponCode] = useState('');
    const [couponMessage, setCouponMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [isVerifyingCoupon, setIsVerifyingCoupon] = useState(false);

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
                    couponId: verifyData.couponId // Pass coupon ID as fallback/primary
                }),
            });
            const updateData = await updateRes.json();

            if (updateData.error) {
                throw new Error(updateData.error);
            }

            // Success
            setCouponMessage({ type: 'success', text: `¡Descuento aplicado! ${verifyData.discountLabel}` });
            
            // Update clientSecret if returned (re-renders Payment Element with new amount)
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
    
    useEffect(() => {
        if (!priceId || !planType) {
            setErrorMessage("Datos del plan inválidos.");
            return;
        }

        // Create a Subscription as soon as the page loads
        fetch("/api/stripe/checkout", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ priceId, planType }),
        })
        .then(async (res) => {
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || "Error del servidor");
            }
            return data;
        })
        .then((data) => {
            if (data.clientSecret) {
                setClientSecret(data.clientSecret);
                if (data.flowType) setFlowType(data.flowType);
                if (data.subscriptionId) setSubscriptionId(data.subscriptionId);
                // Set trial eligibility from backend response
                setIsTrialEligible(data.isTrialEligible);
            } else {
                setErrorMessage("No se pudo iniciar la sesión de pago.");
            }
        })
        .catch((err) => {
            console.error(err);
            setErrorMessage(err.message || "Error de conexión con el servidor.");
        });
    }, [priceId, planType]);

    if (!priceId || !planType) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen p-4">
                <p className="text-destructive font-medium mb-4">Error: Faltan detalles del plan.</p>
                <Button onClick={() => router.back()}>Volver</Button>
            </div>
        );
    }

    const appearance = {
        theme: 'flat',
        variables: {
            colorPrimary: '#10b981',
            borderRadius: '12px',
            fontFamily: 'ui-sans-serif, system-ui, sans-serif',
            spacingUnit: '4px',
            gridRowSpacing: '16px',
        },
        rules: {
            '.Input': {
                backgroundColor: '#ffffff', // White background for inputs
                border: '1px solid #e4e4e7', // Visible light border
                paddingTop: '12px',
                paddingBottom: '12px',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
            },
            '.Input:focus': {
                border: '1px solid #10b981',
                boxShadow: '0 0 0 2px rgba(16, 185, 129, 0.2)',
            },
            '.Label': {
                fontWeight: '500',
                color: '#3f3f46', // zinc-700
                marginBottom: '6px',
            },
            '.Tab': {
                borderColor: '#e4e4e7',
                backgroundColor: '#f4f4f5',
            },
            '.Tab--selected': {
                borderColor: '#10b981',
                backgroundColor: '#ffffff',
                color: '#10b981',
            }
        }
    };

    return (
        <div className="min-h-screen w-full bg-gradient-to-b from-gray-50 to-gray-100 dark:from-zinc-950 dark:to-zinc-900 flex flex-col">
            {/* Minimal Transparent Header */}
            <div className="w-full py-6 px-4 md:px-12 flex items-center justify-between">
                <Button 
                    variant="ghost" 
                    onClick={() => router.back()} 
                    className="group flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm font-medium pl-0 hover:bg-transparent transition-colors"
                >
                    <div className="h-8 w-8 rounded-full bg-white dark:bg-zinc-800 border shadow-sm flex items-center justify-center group-hover:scale-105 transition-transform">
                        <ArrowLeft className="h-4 w-4" />
                    </div>
                    <span>Cancelar</span>
                </Button>
                
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/50 dark:bg-zinc-800/50 backdrop-blur-sm border text-xs font-medium text-muted-foreground shadow-sm">
                    <ShieldCheck className="h-3.5 w-3.5 text-green-600" /> 
                    <span>Pagos Seguros por Stripe</span>
                </div>
            </div>

            <div className="flex-1 flex flex-col items-center pt-4 pb-12 px-4">
                <div className="w-full max-w-xl relative">
                    {/* Decorative gradient orbs */}
                    <div className="absolute -top-24 -left-24 w-72 h-72 bg-gradient-to-br from-green-400/30 to-emerald-600/20 rounded-full blur-3xl opacity-60 dark:opacity-30 pointer-events-none animate-pulse" />
                    <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-gradient-to-tl from-blue-400/30 to-cyan-600/20 rounded-full blur-3xl opacity-60 dark:opacity-30 pointer-events-none animate-pulse" style={{ animationDelay: '1s' }} />

                    {/* Main Card */}
                    <div id="checkout" className="relative z-10 w-full bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl rounded-3xl shadow-2xl shadow-black/5 dark:shadow-black/20 border border-black/5 dark:border-white/5 overflow-hidden p-8">
                        
                        {errorMessage ? (
                            <div className="p-8 text-center flex flex-col items-center justify-center min-h-[400px]">
                                <div className="h-20 w-20 bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 text-red-500 rounded-2xl flex items-center justify-center mb-6 shadow-lg">
                                    <ShieldCheck className="h-10 w-10" />
                                </div>
                                <h3 className="text-xl font-bold mb-3">Error de Inicialización</h3>
                                <p className="text-muted-foreground mb-8 max-w-sm">{errorMessage}</p>
                                <Button size="lg" onClick={() => window.location.reload()}>Reintentar</Button>
                            </div>
                        ) : clientSecret ? (
                            <div className="flex flex-col">
                            {/* Trust Banner for Trial - ONLY SHOW IF ELIGIBLE */}
                            {isTrialEligible && (planType === 'PROFESSIONAL_BASIC' || planType === 'MERCADITO_BASIC') && (
                                <div className="mb-8 p-4 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/10 border border-green-200/60 dark:border-green-800/40 rounded-2xl flex items-start gap-3 shadow-sm">
                                    <div className="h-8 w-8 bg-green-500 rounded-lg flex items-center justify-center shrink-0 shadow-md">
                                        <ShieldCheck className="h-5 w-5 text-white" />
                                    </div>
                                    <div className="text-sm flex-1">
                                        <p className="font-semibold text-foreground mb-1">Prueba gratis por 7 días - Sin cargo inmediato</p>
                                        <p className="text-muted-foreground text-xs leading-relaxed">
                                            Disfruta de todos los beneficios sin costo hoy. Se te cobrará automáticamente el <strong className="text-foreground">{(() => {
                                                const date = new Date();
                                                date.setDate(date.getDate() + 7);
                                                return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long' }).format(date);
                                            })()}</strong> si no cancelas antes. Puedes cancelar en cualquier momento.
                                        </p>
                                    </div>
                                </div>
                            )}
                                
                                {/* Coupon Input Section */}
                                <div className="mb-6 space-y-3">
                                    <div className="flex gap-2">
                                        <div className="relative flex-1">
                                            <Tag className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                            <Input 
                                                placeholder="Código de descuento" 
                                                className="pl-9 bg-gray-50/50 border-gray-200"
                                                value={couponCode}
                                                onChange={(e) => setCouponCode(e.target.value)}
                                                disabled={isVerifyingCoupon || (couponMessage?.type === 'success')}
                                            />
                                        </div>
                                        <Button 
                                            variant="outline" 
                                            onClick={handleApplyCoupon}
                                            disabled={!couponCode || isVerifyingCoupon || (couponMessage?.type === 'success')}
                                        >
                                            {isVerifyingCoupon ? <Loader2 className="h-4 w-4 animate-spin" /> : "Aplicar"}
                                        </Button>
                                    </div>
                                    {couponMessage && (
                                        <div className={`text-sm flex items-center gap-2 ${couponMessage.type === 'success' ? 'text-green-600' : 'text-red-500'}`}>
                                            {couponMessage.type === 'success' ? <Check className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                                            {couponMessage.text}
                                        </div>
                                    )}
                                </div>

                                <Elements key={clientSecret} stripe={stripePromise} options={{ clientSecret, appearance: appearance as any }}>
                                    <CheckoutForm planType={planType} flowType={flowType} subscriptionId={subscriptionId} isTrialEligible={isTrialEligible} />
                                </Elements>

                                {/* Footer Note */}
                                <div className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground/50">
                                    <ShieldCheck className="h-3 w-3" />
                                    <span>Encriptación SSL de 256-bits</span>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center min-h-[400px] text-muted-foreground">
                                <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                                <p className="text-sm font-medium">Cargando pasarela segura...</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
