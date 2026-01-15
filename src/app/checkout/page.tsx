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
        <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 flex flex-col">
            {/* Minimal Header */}
            <div className="bg-background border-b py-4 px-4 md:px-8 flex items-center justify-between sticky top-0 z-10">
                <Button variant="ghost" size="sm" onClick={() => router.back()} className="text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Cancelar y Volver
                </Button>
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <ShieldCheck className="h-4 w-4 text-green-600" /> Pago Seguro con Stripe
                </div>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center p-4">
                <div id="checkout" className="w-full max-w-3xl bg-background rounded-2xl shadow-xl border overflow-hidden min-h-[400px]">
                    {errorMessage ? (
                        <div className="p-8 text-center text-destructive">
                            <p>{errorMessage}</p>
                            <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>Reintentar</Button>
                        </div>
                    ) : clientSecret ? (
                        <EmbeddedCheckoutProvider
                            stripe={stripePromise}
                            options={{ clientSecret }}
                        >
                            <EmbeddedCheckout className="h-full w-full" />
                        </EmbeddedCheckoutProvider>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-[400px] text-muted-foreground">
                            <Loader2 className="h-10 w-10 animate-spin mb-4 text-primary" />
                            <p>Cargando opciones de pago...</p>
                        </div>
                    )}
                </div>
                <p className="mt-6 text-xs text-muted-foreground text-center max-w-sm">
                    Estás a un paso de potenciar tu negocio. Tu suscripción se activará inmediatamente después del pago.
                </p>
            </div>
        </div>
    )
}
