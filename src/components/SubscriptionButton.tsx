"use client";

import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { checkoutHref } from "@/lib/plans";

interface SubscriptionButtonProps {
    planType: string;
    priceId: string;
    currentPlan?: string;
    isCurrent?: boolean;
}

export function SubscriptionButton({ planType, currentPlan, isCurrent }: SubscriptionButtonProps) {
    const [loading, setLoading] = useState(false);

    const handleSubscribe = () => {
        setLoading(true);
        // Redirect to Embedded Checkout Page
        window.location.href = checkoutHref(planType);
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
