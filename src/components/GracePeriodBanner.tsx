"use client";

import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useState } from "react";

interface GracePeriodBannerProps {
    graceDeadline: string; // ISO string
    planName: string;
    isPremium: boolean;
    isMercadito: boolean;
}

export function GracePeriodBanner({ graceDeadline, planName }: GracePeriodBannerProps) {
    const [dismissed, setDismissed] = useState(false);
    if (dismissed) return null;

    const deadline = new Date(graceDeadline);
    const daysLeft = Math.max(0, Math.ceil((deadline.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
    const deadlineStr = deadline.toLocaleDateString("es-MX", { day: "numeric", month: "long" });

    return (
        <div className="w-full bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/60 px-4 py-3">
            <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                    <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                            {daysLeft > 0
                                ? `⏳ Quedan ${daysLeft} día${daysLeft !== 1 ? "s" : ""} para renovar tu plan ${planName}`
                                : `🚨 Hoy vence tu periodo de gracia — renueva ahora`}
                        </p>
                        <p className="text-xs text-amber-700 dark:text-amber-400/80 mt-0.5">
                            Los beneficios de {planName} están en pausa hasta que se acredite el pago. Si no se cobra antes del {deadlineStr}, tu cuenta queda en el plan gratuito. Tus datos se conservan.
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-8 sm:ml-0">
                    <Button
                        size="sm"
                        className="rounded-full bg-amber-600 hover:bg-amber-700 text-white font-bold h-8 px-4 text-xs"
                        asChild
                    >
                        <Link href="/suscripcion">Renovar ahora</Link>
                    </Button>
                    <button
                        onClick={() => setDismissed(true)}
                        className="text-amber-600 dark:text-amber-400 hover:text-amber-800 p-1 rounded-full"
                        aria-label="Cerrar"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}
