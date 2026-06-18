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
import { Loader2, ArrowLeft, ShieldCheck, Check, Tag, Lock, CreditCard, Sparkles, Star, Zap, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import Image from "next/image";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

// Plan metadata for the order summary
const PLAN_INFO: Record<string, { name: string; price: string; priceNumber: string; period: string; features: string[]; icon: React.ReactNode; color: string; gradient: string }> = {
    'PROFESSIONAL_BASIC': {
        name: 'Profesional Básico',
        price: '$49',
        priceNumber: '49',
        period: '/mes',
        icon: <Zap className="h-5 w-5" />,
        color: 'text-blue-600',
        gradient: 'from-blue-500/20 to-indigo-500/10',
        features: [
            'Ofertas de empleo ilimitadas',
            'Hasta 3 oficios por perfil',
            '1 Anuncio semanal',
            'Recepción de reseñas',
            'Galería de 5 imágenes',
            'Agenda de citas',
        ],
    },
    'PROFESSIONAL_PREMIUM': {
        name: 'Profesional Premium',
        price: '$69',
        priceNumber: '69',
        period: '/mes',
        icon: <Crown className="h-5 w-5" />,
        color: 'text-amber-600',
        gradient: 'from-amber-500/20 to-orange-500/10',
        features: [
            'Perfil Verificado (Palomita Azul)',
            'Prioridad en búsquedas',
            'Galería ilimitada',
            'Anuncios ilimitados',
            'Oficios ilimitados',
            'Perfiles ilimitados',
        ],
    },
    'MERCADITO_PLUS': {
        name: 'Mercadito Plus',
        price: '$39',
        priceNumber: '39',
        period: '/mes',
        icon: <Star className="h-5 w-5" />,
        color: 'text-emerald-600',
        gradient: 'from-emerald-500/20 to-teal-500/10',
        features: [
            'Perfil Verificado (Palomita Azul)',
            'Prioridad en publicaciones',
            'Publicaciones ilimitadas',
            'Imágenes ilimitadas',
            'Galería de perfil ilimitada',
            'Catálogo ilimitado',
        ],
    },
};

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
            {message && <div className="text-red-600 dark:text-red-400 text-sm mt-4 text-center bg-red-50 dark:bg-red-950/30 p-3 rounded-xl border border-red-200 dark:border-red-800/50">{message}</div>}
            
            <div className="flex items-start space-x-3 mt-6 p-4 bg-muted/30 rounded-xl border border-border/50">
                <Checkbox 
                    id="terms" 
                    checked={termsAccepted} 
                    onCheckedChange={(checked) => setTermsAccepted(checked === true)} 
                    className="mt-0.5"
                />
                <div className="grid gap-1.5 leading-none">
                    <label
                        htmlFor="terms"
                        className="text-sm leading-relaxed peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-muted-foreground cursor-pointer"
                    >
                        He leído y acepto los <Link href="/terms" className="font-medium underline underline-offset-2 hover:text-foreground transition-colors" target="_blank">Términos y Condiciones</Link> y la <Link href="/privacy" className="font-medium underline underline-offset-2 hover:text-foreground transition-colors" target="_blank">Política de Privacidad</Link>.
                    </label>
                </div>
            </div>

            <Button 
                disabled={isLoading || !stripe || !elements || !termsAccepted} 
                className="w-full mt-6 rounded-xl h-12 font-semibold text-base shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.01] active:scale-[0.99]"
            >
                {isLoading ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Procesando...
                    </>
                ) : (
                    <>
                        <Lock className="mr-2 h-4 w-4" />
                        {(isTrialEligible && (planType === 'PROFESSIONAL_BASIC' || planType === 'MERCADITO_PLUS')) ? "Iniciar Prueba Gratis" : "Confirmar Suscripción"}
                    </>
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
    
    // Trial State
    const [isTrialEligible, setIsTrialEligible] = useState(false);
    
    // Coupon State
    const [subscriptionId, setSubscriptionId] = useState<string | null>(null);
    const [couponCode, setCouponCode] = useState('');
    const [couponMessage, setCouponMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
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
    
    useEffect(() => {
        if (!priceId || !planType) {
            setErrorMessage("Datos del plan inválidos.");
            return;
        }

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
            colorPrimary: '#18181b', // zinc-900, matching FyNe's dark primary
            borderRadius: '10px',
            fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
            spacingUnit: '4px',
            gridRowSpacing: '16px',
            colorBackground: '#ffffff',
            colorText: '#18181b',
            colorTextSecondary: '#71717a',
            colorDanger: '#ef4444',
        },
        rules: {
            '.Input': {
                backgroundColor: '#fafafa',
                border: '1.5px solid #e4e4e7',
                paddingTop: '12px',
                paddingBottom: '12px',
                borderRadius: '10px',
                boxShadow: 'none',
                fontSize: '15px',
                transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
            },
            '.Input:focus': {
                border: '1.5px solid #18181b',
                boxShadow: '0 0 0 3px rgba(24, 24, 27, 0.08)',
                backgroundColor: '#ffffff',
            },
            '.Input:hover': {
                border: '1.5px solid #a1a1aa',
            },
            '.Label': {
                fontWeight: '500',
                color: '#3f3f46',
                marginBottom: '6px',
                fontSize: '13px',
                textTransform: 'uppercase' as const,
                letterSpacing: '0.03em',
            },
            '.Tab': {
                borderColor: '#e4e4e7',
                backgroundColor: '#fafafa',
                borderRadius: '10px',
                fontWeight: '500',
                transition: 'all 0.2s ease',
            },
            '.Tab:hover': {
                backgroundColor: '#f4f4f5',
                borderColor: '#d4d4d8',
            },
            '.Tab--selected': {
                borderColor: '#18181b',
                backgroundColor: '#ffffff',
                color: '#18181b',
                boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
            },
            '.Error': {
                color: '#ef4444',
                fontSize: '13px',
            },
        }
    };

    return (
        <div className="min-h-screen w-full bg-gradient-to-br from-gray-50 via-white to-gray-100/80 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 flex flex-col">
            {/* Header */}
            <div className="w-full py-4 px-4 md:px-8 flex items-center justify-between border-b border-border/40 bg-background/80 backdrop-blur-md sticky top-0 z-50">
                <Button 
                    variant="ghost" 
                    onClick={() => router.back()} 
                    className="group flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm font-medium pl-0 hover:bg-transparent transition-colors"
                >
                    <div className="h-8 w-8 rounded-full bg-muted/80 flex items-center justify-center group-hover:bg-muted transition-colors">
                        <ArrowLeft className="h-4 w-4" />
                    </div>
                    <span className="hidden sm:inline">Volver</span>
                </Button>
                
                <div className="flex items-center gap-2">
                    <div className="relative w-6 h-6">
                        <Image src="/3.png" alt="FyNe" fill className="object-contain dark:invert" />
                    </div>
                    <span className="font-bold text-sm tracking-tight">FyNe</span>
                </div>

                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <Lock className="h-3 w-3" />
                    <span className="hidden sm:inline">Pago Seguro</span>
                    <span className="sm:hidden">SSL</span>
                </div>
            </div>

            <div className="flex-1 flex flex-col lg:flex-row">
                {/* LEFT: Order Summary Panel */}
                <div className="lg:w-[440px] xl:w-[480px] lg:border-r border-border/40 bg-muted/20 dark:bg-zinc-900/50 p-6 md:p-8 lg:p-10 lg:sticky lg:top-[57px] lg:h-[calc(100vh-57px)] lg:overflow-y-auto">
                    <div className="max-w-md mx-auto lg:max-w-none">
                        {/* Plan Badge */}
                        {plan && (
                            <div className="space-y-6">
                                <div>
                                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">Resumen del pedido</p>
                                    
                                    <div className={`p-5 rounded-2xl bg-gradient-to-br ${plan.gradient} border border-border/50 dark:border-border/30`}>
                                        <div className="flex items-start gap-4">
                                            <div className={`h-12 w-12 rounded-xl bg-background shadow-sm border border-border/50 flex items-center justify-center ${plan.color}`}>
                                                {plan.icon}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h2 className="font-bold text-lg text-foreground leading-tight">{plan.name}</h2>
                                                <div className="flex items-baseline gap-1 mt-1">
                                                    <span className="text-3xl font-black tracking-tight text-foreground">{plan.price}</span>
                                                    <span className="text-sm text-muted-foreground font-medium">MXN{plan.period}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Trial Banner */}
                                {isTrialEligible && (planType === 'PROFESSIONAL_BASIC' || planType === 'MERCADITO_PLUS') && (
                                    <div className="p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-800/40 rounded-2xl">
                                        <div className="flex items-start gap-3">
                                            <div className="h-8 w-8 bg-blue-500 rounded-lg flex items-center justify-center shrink-0 shadow-sm">
                                                <Sparkles className="h-4 w-4 text-white" />
                                            </div>
                                            <div className="text-sm flex-1">
                                                <p className="font-semibold text-blue-800 dark:text-blue-300 mb-1">7 días de prueba gratis</p>
                                                <p className="text-blue-700/80 dark:text-blue-400/80 text-xs leading-relaxed">
                                                    Sin cargo hoy. Se cobrará el <strong className="text-blue-800 dark:text-blue-300">{(() => {
                                                        const date = new Date();
                                                        date.setDate(date.getDate() + 7);
                                                        return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long' }).format(date);
                                                    })()}</strong> si no cancelas.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Features List */}
                                <div className="space-y-3">
                                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Incluye</p>
                                    <ul className="space-y-2.5">
                                        {plan.features.map((feature, i) => (
                                            <li key={i} className="flex items-center gap-3 text-sm">
                                                <div className="h-5 w-5 rounded-full bg-foreground/10 flex items-center justify-center shrink-0">
                                                    <Check className="h-3 w-3 text-foreground stroke-[2.5]" />
                                                </div>
                                                <span className="text-foreground/80">{feature}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {/* Divider */}
                                <div className="w-full h-px bg-border/60" />

                                {/* Trust Signals */}
                                <div className="space-y-3">
                                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                        <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                                        <span>Encriptación SSL de 256-bits</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                        <CreditCard className="h-4 w-4 text-muted-foreground/60 shrink-0" />
                                        <span>Procesado de forma segura por Stripe</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                        <svg className="h-4 w-4 text-muted-foreground/60 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                                        </svg>
                                        <span>Cancela en cualquier momento sin penalización</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Fallback if no plan info */}
                        {!plan && (
                            <div className="text-center py-8 text-muted-foreground">
                                <CreditCard className="h-10 w-10 mx-auto mb-3 opacity-30" />
                                <p className="text-sm">Cargando detalles del plan...</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* RIGHT: Payment Form */}
                <div className="flex-1 flex flex-col items-center justify-start p-6 md:p-8 lg:p-10">
                    <div className="w-full max-w-lg">
                        
                        {errorMessage ? (
                            <div className="bg-background rounded-3xl border border-border shadow-xl p-8 text-center flex flex-col items-center justify-center min-h-[400px]">
                                <div className="h-16 w-16 bg-red-50 dark:bg-red-950/30 text-red-500 rounded-2xl flex items-center justify-center mb-6">
                                    <ShieldCheck className="h-8 w-8" />
                                </div>
                                <h3 className="text-xl font-bold mb-3">Error de Inicialización</h3>
                                <p className="text-muted-foreground mb-8 max-w-sm text-sm leading-relaxed">{errorMessage}</p>
                                <Button size="lg" onClick={() => window.location.reload()} className="rounded-xl">
                                    Reintentar
                                </Button>
                            </div>
                        ) : clientSecret ? (
                            <div className="flex flex-col gap-6">
                                {/* Section Header */}
                                <div>
                                    <h2 className="text-xl font-bold text-foreground">Método de pago</h2>
                                    <p className="text-sm text-muted-foreground mt-1">Ingresa los datos de tu tarjeta de débito o crédito</p>
                                </div>

                                {/* Coupon Input */}
                                <div className="space-y-2.5">
                                    <div className="flex gap-2">
                                        <div className="relative flex-1">
                                            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input 
                                                placeholder="Código de descuento" 
                                                className="pl-9 h-10 bg-muted/30 border-border/60 rounded-xl text-sm focus-visible:ring-1 focus-visible:ring-foreground/20"
                                                value={couponCode}
                                                onChange={(e) => setCouponCode(e.target.value)}
                                                disabled={isVerifyingCoupon || (couponMessage?.type === 'success')}
                                            />
                                        </div>
                                        <Button 
                                            variant="outline" 
                                            onClick={handleApplyCoupon}
                                            disabled={!couponCode || isVerifyingCoupon || (couponMessage?.type === 'success')}
                                            className="rounded-xl h-10 px-5 text-sm font-medium"
                                        >
                                            {isVerifyingCoupon ? <Loader2 className="h-4 w-4 animate-spin" /> : "Aplicar"}
                                        </Button>
                                    </div>
                                    {couponMessage && (
                                        <div className={`text-sm flex items-center gap-2 px-3 py-2 rounded-lg ${
                                            couponMessage.type === 'success' 
                                                ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50' 
                                                : 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50'
                                        }`}>
                                            {couponMessage.type === 'success' ? <Check className="h-4 w-4 shrink-0" /> : <ShieldCheck className="h-4 w-4 shrink-0" />}
                                            <span>{couponMessage.text}</span>
                                        </div>
                                    )}
                                </div>

                                {/* Stripe Payment Element */}
                                <div className="bg-background rounded-2xl border border-border/60 shadow-sm p-5 md:p-6">
                                    <Elements key={clientSecret} stripe={stripePromise} options={{ clientSecret, appearance: appearance as any }}>
                                        <CheckoutForm planType={planType} flowType={flowType} subscriptionId={subscriptionId} isTrialEligible={isTrialEligible} />
                                    </Elements>
                                </div>

                                {/* Footer Security Badge */}
                                <div className="flex items-center justify-center gap-4 pt-2">
                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground/50">
                                        <Lock className="h-3 w-3" />
                                        <span>SSL 256-bits</span>
                                    </div>
                                    <div className="h-3 w-px bg-border/50" />
                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground/50">
                                        <ShieldCheck className="h-3 w-3" />
                                        <span>Stripe Secure</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center min-h-[400px] text-muted-foreground">
                                <div className="relative">
                                    <div className="h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center">
                                        <Loader2 className="h-8 w-8 animate-spin text-foreground/30" />
                                    </div>
                                </div>
                                <p className="text-sm font-medium mt-4">Preparando pasarela de pago...</p>
                                <p className="text-xs text-muted-foreground/60 mt-1">Esto puede tardar unos segundos</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
