"use client";

import { Check, CreditCard, ShieldCheck, Sparkles } from "lucide-react";
import type { CheckoutPlanInfo } from "./plan-info";

export function CheckoutOrderSummary({
  plan,
  planType,
  isTrialEligible,
}: {
  plan: CheckoutPlanInfo | null;
  planType: string | null;
  isTrialEligible: boolean;
}) {
  return (
    <div className="lg:w-[440px] xl:w-[480px] lg:border-r border-border/40 bg-muted/20 dark:bg-zinc-900/50 p-6 md:p-8 lg:p-10 lg:sticky lg:top-[57px] lg:h-[calc(100vh-57px)] lg:overflow-y-auto">
      <div className="max-w-md mx-auto lg:max-w-none">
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

            {isTrialEligible && (planType === "PROFESSIONAL_BASIC" || planType === "MERCADITO_PLUS") && (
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
                        return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long" }).format(date);
                      })()}</strong> si no cancelas.
                    </p>
                  </div>
                </div>
              </div>
            )}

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

            <div className="w-full h-px bg-border/60" />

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

        {!plan && (
          <div className="text-center py-8 text-muted-foreground">
            <CreditCard className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Cargando detalles del plan...</p>
          </div>
        )}
      </div>
    </div>
  );
}
