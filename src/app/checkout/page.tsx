"use client";

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { loadStripe } from '@stripe/stripe-js';
import {
  EmbeddedCheckoutProvider,
  EmbeddedCheckout
} from '@stripe/react-stripe-js';
import { Loader2, ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

// Make sure to call loadStripe outside of a component’s render to avoid
// recreating the Stripe object on every render.
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

export default function CheckoutPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const priceId = searchParams.get('priceId');
    const planType = searchParams.get('planType');
    
    const [clientSecret, setClientSecret] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        if (!priceId || !planType) {
            setErrorMessage("Datos del plan inválidos.");
            return;
        }

        // Create a Checkout Session as soon as the page loads
        fetch("/api/stripe/checkout", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ priceId, planType }),
        })
        .then((res) => res.json())
        .then((data) => {
            if (data.clientSecret) {
                setClientSecret(data.clientSecret);
            } else {
                setErrorMessage("No se pudo iniciar la sesión de pago.");
            }
        })
        .catch((err) => {
            console.error(err);
            setErrorMessage("Error de conexión con el servidor.");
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
                <div className="w-full max-w-3xl relative">
                    {/* Decorative gradient orbs */}
                    <div className="absolute -top-24 -left-24 w-72 h-72 bg-gradient-to-br from-green-400/30 to-emerald-600/20 rounded-full blur-3xl opacity-60 dark:opacity-30 pointer-events-none animate-pulse" />
                    <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-gradient-to-tl from-blue-400/30 to-cyan-600/20 rounded-full blur-3xl opacity-60 dark:opacity-30 pointer-events-none animate-pulse" style={{ animationDelay: '1s' }} />

                    {/* Main Card */}
                    <div id="checkout" className="relative z-10 w-full bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl rounded-3xl shadow-2xl shadow-black/5 dark:shadow-black/20 border border-black/5 dark:border-white/5 overflow-hidden">
                        
                        {errorMessage ? (
                            <div className="p-12 text-center flex flex-col items-center justify-center min-h-[500px]">
                                <div className="h-20 w-20 bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 text-red-500 rounded-2xl flex items-center justify-center mb-6 shadow-lg">
                                    <ShieldCheck className="h-10 w-10" />
                                </div>
                                <h3 className="text-2xl font-bold mb-3">Error de Inicialización</h3>
                                <p className="text-muted-foreground mb-8 max-w-md">{errorMessage}</p>
                                <Button size="lg" onClick={() => window.location.reload()}>Reintentar</Button>
                            </div>
                        ) : clientSecret ? (
                            <div className="flex flex-col">
                                {/* Trust Banner for Trial */}
                                {planType === 'PROFESSIONAL_BASIC' && (
                                    <div className="mx-8 mt-8 p-5 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/10 border border-green-200/60 dark:border-green-800/40 rounded-2xl flex items-start gap-4 shadow-sm">
                                        <div className="h-10 w-10 bg-green-500 rounded-xl flex items-center justify-center shrink-0 shadow-md">
                                            <ShieldCheck className="h-6 w-6 text-white" />
                                        </div>
                                        <div className="text-sm flex-1">
                                            <p className="font-semibold text-foreground mb-1.5 text-base">🎉 Prueba gratis - Sin cargo inmediato</p>
                                            <p className="text-muted-foreground leading-relaxed">Solo necesitamos validar tu método de pago. <strong className="text-foreground">No se realizará ningún cargo hoy</strong>. Cancela cuando quieras antes de que termine tu periodo de prueba.</p>
                                        </div>
                                    </div>
                                )}
                                
                                {/* Stripe Checkout Container */}
                                <div className="px-8 pt-6 pb-8">
                                    <EmbeddedCheckoutProvider
                                        stripe={stripePromise}
                                        options={{ 
                                        clientSecret,
                                        appearance: {
                                            theme: 'flat',
                                            variables: {
                                                colorPrimary: '#10b981',
                                                borderRadius: '16px',
                                                fontFamily: 'ui-sans-serif, system-ui, sans-serif',
                                                // colorBackground: '#ffffff', // Keeping default to blend with container, inputs will pop
                                            },
                                            rules: {
                                                '.Input': {
                                                    backgroundColor: '#f4f4f5', // zinc-100
                                                    border: '1px solid transparent', // softer look
                                                    paddingTop: '12px',
                                                    paddingBottom: '12px',
                                                },
                                                '.Input:focus': {
                                                    border: '1px solid #10b981',
                                                    backgroundColor: '#ffffff',
                                                    boxShadow: '0 2px 8px rgba(16, 185, 129, 0.1)',
                                                },
                                                '.Label': {
                                                    fontWeight: '500',
                                                    color: '#71717a', // zinc-500
                                                    marginBottom: '4px',
                                                },
                                                '.Tab': {
                                                    backgroundColor: '#f4f4f5',
                                                    border: '1px solid transparent',
                                                },
                                                '.Tab:hover': {
                                                    backgroundColor: '#e4e4e7',
                                                },
                                                '.Tab--selected': {
                                                    backgroundColor: '#ffffff',
                                                    borderColor: '#10b981',
                                                    boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                                                }
                                            }
                                        }
                                    } as any}
                                    >
                                        <div className="w-full">
                                            <EmbeddedCheckout />
                                        </div>
                                    </EmbeddedCheckoutProvider>
                                </div>

                                {/* Footer Note */}
                                <div className="px-8 pb-6 pt-2">
                                    <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground/70 bg-muted/30 rounded-xl py-3 px-4">
                                        <ShieldCheck className="h-3.5 w-3.5 text-green-600" />
                                        <span>Procesamiento seguro mediante <strong className="text-foreground">Stripe</strong></span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center min-h-[600px] text-muted-foreground p-12">
                                <div className="relative mb-8">
                                    <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse" />
                                    <Loader2 className="h-16 w-16 animate-spin text-primary relative z-10" />
                                </div>
                                <p className="text-base font-medium tracking-wide">Preparando tu compra segura...</p>
                                <p className="text-sm text-muted-foreground/60 mt-2">Un momento por favor</p>
                            </div>
                        )}
                    </div>
                </div>
                
                <p className="mt-8 text-xs text-muted-foreground/50 text-center max-w-md leading-relaxed">
                    Al completar el pago, aceptas nuestros <span className="underline">términos y condiciones</span>. La renovación es automática y puedes cancelar cuando desees.
                </p>
            </div>
        </div>
    )
}
