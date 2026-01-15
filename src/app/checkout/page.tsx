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
                <div className="w-full max-w-4xl relative">
                    {/* Decorative blurred blob */}
                    <div className="absolute -top-20 -left-20 w-64 h-64 bg-primary/20 rounded-full blur-3xl opacity-50 dark:opacity-20 pointer-events-none" />
                    <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl opacity-50 dark:opacity-20 pointer-events-none" />

                    <div id="checkout" className="relative z-10 w-full bg-white dark:bg-zinc-900 rounded-[2rem] shadow-2xl shadow-black/5 dark:shadow-black/20 border border-black/5 dark:border-white/5 overflow-hidden min-h-[500px]">
                        {errorMessage ? (
                            <div className="p-12 text-center flex flex-col items-center justify-center h-[500px]">
                                <div className="h-16 w-16 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-full flex items-center justify-center mb-4">
                                    <ShieldCheck className="h-8 w-8 text-red-500" />
                                </div>
                                <h3 className="text-xl font-bold mb-2">Error de Inicialización</h3>
                                <p className="text-muted-foreground mb-6">{errorMessage}</p>
                                <Button onClick={() => window.location.reload()}>Reintentar</Button>
                            </div>
                        ) : clientSecret ? (
                            <EmbeddedCheckoutProvider
                                stripe={stripePromise}
                                options={{ 
                                    clientSecret,
                                    // @ts-ignore - Appearance is valid but types might be outdated
                                    appearance: {
                                        theme: 'stripe',
                                        variables: {
                                            borderRadius: '16px',
                                            colorPrimary: '#000000', 
                                            fontFamily: '"Inter", system-ui, sans-serif',
                                            colorBackground: 'transparent', 
                                        },
                                        rules: {
                                            '.Input': {
                                                boxShadow: 'none',
                                                border: '1px solid #e2e8f0'
                                            }
                                        }
                                    } 
                                }}
                            >
                                <div className="p-2 md:p-4 h-full">
                                    <EmbeddedCheckout className="h-full w-full" />
                                </div>
                            </EmbeddedCheckoutProvider>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-[500px] text-muted-foreground">
                                <Loader2 className="h-12 w-12 animate-spin mb-6 text-foreground/20" />
                                <p className="text-sm font-medium tracking-wide uppercase opacity-70">Preparando tu compra segura...</p>
                            </div>
                        )}
                    </div>
                </div>
                
                <p className="mt-8 text-xs text-muted-foreground/60 text-center max-w-sm">
                    Al completar el pago, aceptas nuestros términos y condiciones. La renovación es automática.
                </p>
            </div>
        </div>
    )
}
