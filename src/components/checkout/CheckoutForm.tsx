"use client";

import { useState, useRef } from "react";
import { PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";
import { loginWithCallback } from "@/lib/safe-callback-url";

export function CheckoutForm({
    planType,
    flowType,
    subscriptionId,
    isTrialEligible,
    onPaymentFailed,
    returnToApp = false,
}: {
    planType: string | null;
    flowType: "payment" | "setup";
    subscriptionId: string | null;
    isTrialEligible: boolean;
    onPaymentFailed?: (message: string) => void;
    returnToApp?: boolean;
}) {
    const stripe = useStripe();
    const elements = useElements();
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const submitBusyRef = useRef(false);

    const paymentReturnUrl = () => {
        const params = new URLSearchParams();
        if (planType) params.set("planType", planType);
        if (returnToApp) params.set("client", "app");
        const query = params.toString();
        return `${window.location.origin}/return${query ? `?${query}` : ""}`;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isLoading || submitBusyRef.current || !stripe || !elements) {
            return;
        }

        submitBusyRef.current = true;
        setIsLoading(true);
        setMessage(null);

        let error;

        if (flowType === "setup") {
            const result = await stripe.confirmSetup({
                elements,
                redirect: "if_required",
                confirmParams: {
                    return_url: paymentReturnUrl(),
                },
            });
            error = result.error;
        } else {
            const result = await stripe.confirmPayment({
                elements,
                redirect: "if_required",
                confirmParams: {
                    return_url: paymentReturnUrl(),
                },
            });
            error = result.error;
        }

        if (error) {
            let nextMessage = "Ocurrió un error inesperado.";
            if (error.type === "card_error" || error.type === "validation_error") {
                if (error.code === "insufficient_funds") {
                    nextMessage = "Tu banco rechazó el cobro por fondos insuficientes. Recarga la tarjeta e inténtalo de nuevo.";
                } else {
                    nextMessage = error.message || "Ocurrió un error.";
                }
            }
            setMessage(nextMessage);
            setIsLoading(false);
            submitBusyRef.current = false;
            // Un PaymentIntent rechazado no se puede reutilizar. Pedimos uno nuevo
            // para que, tras recargar la tarjeta, el mismo número sí cobre.
            if (error.type === "card_error") {
                onPaymentFailed?.(nextMessage);
            }
        } else {
            // Success! If Stripe didn't redirect automatically, we do it manually.
            // Si fue SETUP, hay que cobrar el invoice ahora. Sin subscriptionId no fingir éxito.
            if (flowType === "setup") {
                if (!subscriptionId) {
                    const failMessage = "No se pudo finalizar la suscripción. Recarga e inténtalo de nuevo.";
                    setMessage(failMessage);
                    setIsLoading(false);
                    submitBusyRef.current = false;
                    onPaymentFailed?.(failMessage);
                    return;
                }
                try {
                    setMessage("Finalizando suscripción...");

                    const res = await fetch("/api/stripe/finalize-setup", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ subscriptionId }),
                    });
                    if (res.status === 401) {
                        window.location.href = loginWithCallback();
                        return;
                    }
                    const data = await res.json();

                    // HANDLE 3DS SCA
                    if (data.requiresAction && data.clientSecret) {
                        const { error: confirmError, paymentIntent } = await stripe.confirmCardPayment(data.clientSecret);
                        if (confirmError) {
                            console.error("3DS failed", confirmError);
                            const authMessage = confirmError.message || "La autenticación del pago falló.";
                            setMessage(authMessage);
                            setIsLoading(false);
                            submitBusyRef.current = false;
                            onPaymentFailed?.(authMessage);
                            return;
                        }
                        if (paymentIntent && paymentIntent.status === "succeeded") {
                            // Success!
                        } else {
                            const failMessage = "El pago no se pudo completar.";
                            setMessage(failMessage);
                            setIsLoading(false);
                            submitBusyRef.current = false;
                            onPaymentFailed?.(failMessage);
                            return;
                        }
                    } else if (!res.ok || (data.status !== "paid" && data.status !== "trialing" && data.status !== "active")) {
                        // CRITICAL: If payment failed despite setup success, BLOCK.
                        console.error("Payment failed after setup:", data);
                        const failMessage = typeof data.error === "string" ? data.error : "La tarjeta se guardó pero el cobro falló. Recarga e inténtalo de nuevo con la misma tarjeta, o usa otra.";
                        setMessage(failMessage);
                        setIsLoading(false);
                        submitBusyRef.current = false;
                        onPaymentFailed?.(failMessage);
                        return;
                    }
                } catch (e) {
                    console.error("Finalize error", e);
                    const failMessage = e instanceof Error ? e.message : "Error al procesar el cobro final. Por favor verifica tu banca.";
                    setMessage(failMessage);
                    setIsLoading(false);
                    submitBusyRef.current = false;
                    return;
                }
            }

            const returnUrl = paymentReturnUrl();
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
                        {(isTrialEligible && (planType === "PROFESSIONAL_BASIC" || planType === "MERCADITO_PLUS")) ? "Iniciar Prueba Gratis" : "Confirmar Suscripción"}
                    </>
                )}
            </Button>
        </form>
    );
}
