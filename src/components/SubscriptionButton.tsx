"use client";

import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useState } from "react";

interface SubscriptionButtonProps {
    planType: string;
    priceId: string;
    currentPlan?: string;
    isCurrent?: boolean;
}

export function SubscriptionButton({ planType, priceId, currentPlan, isCurrent }: SubscriptionButtonProps) {
    const [loading, setLoading] = useState(false);

    const handleSubscribe = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/stripe/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    priceId,
                    planType
                })
            });

            const data = await res.json();
            
            if (data.url) {
                window.location.href = data.url;
            } else {
                throw new Error("No URL returned");
            }

        } catch (error) {
            console.error(error);
            alert("Error al iniciar suscripción");
        } finally {
            setLoading(false);
        }
    };

    if (isCurrent) {
        return (
            <Button disabled variant="outline" className="w-full border-green-500 text-green-600 bg-green-50">
                Plan Actual
            </Button>
        );
    }

    return (
        <Button onClick={handleSubscribe} disabled={loading} className="w-full" variant={currentPlan ? "outline" : "default"}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {currentPlan ? "Cambiar Plan" : "Suscribirse"}
        </Button>
    );
}
