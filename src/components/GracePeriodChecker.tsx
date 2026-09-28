"use client";

import { useEffect, useState } from "react";
import { GracePeriodBanner } from "./GracePeriodBanner";

export function GracePeriodChecker() {
    const [gracePeriodInfo, setGracePeriodInfo] = useState<{
        graceDeadline: string;
        planName: string;
        isPremium: boolean;
        isMercadito: boolean;
    } | null>(null);

    useEffect(() => {
        const check = async () => {
            try {
                const res = await fetch("/api/users/me", { cache: "no-store" });
                if (!res.ok) return;
                const data = await res.json();
                const subs = data.user?.subscriptions || [];
                const now = new Date();
                const sub = subs.find((s: { graceDeadline?: string | null }) =>
                    s.graceDeadline && new Date(s.graceDeadline) > now
                );
                if (!sub || !sub.graceDeadline) return;

                // Solo mostrar si el graceDeadline todavía está en el futuro
                const deadline = new Date(sub.graceDeadline);
                if (deadline <= new Date()) return;

                const isPremium = sub.planType?.includes("PREMIUM") ?? false;
                const isMercadito = sub.planType?.includes("MERCADITO") ?? false;
                const planName = isPremium
                    ? (isMercadito ? "Mercadito Premium" : "Profesional Premium")
                    : (isMercadito ? "Mercadito Básico" : "Profesional Básico");

                setGracePeriodInfo({
                    graceDeadline: sub.graceDeadline,
                    planName,
                    isPremium,
                    isMercadito,
                });
            } catch {
                // silently ignore
            }
        };

        check();
    }, []);

    if (!gracePeriodInfo) return null;

    return <GracePeriodBanner {...gracePeriodInfo} />;
}
