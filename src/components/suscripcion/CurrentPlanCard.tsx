"use client";

import { Button } from "@/components/ui/button";
import {
  type CurrentPlanSub,
  daysUntil,
  formatPlanName,
  formatStatus,
  statusColorClass,
} from "./plan-helpers";

const BASIC_PLAN_TYPE = "PROFESSIONAL_BASIC";

export function CurrentPlanCard({
  activeSub,
  onSelectPlan,
  onRequestCancel,
}: {
  activeSub: CurrentPlanSub;
  onSelectPlan: (planType: string) => void;
  onRequestCancel: () => void;
}) {
  const isPremium = activeSub.planType.includes("PREMIUM");

  return (
    <div className="bg-card rounded-3xl border shadow-sm p-6 mb-8">
      <h2 className="text-xl font-semibold mb-4">Tu Plan Actual</h2>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="text-lg font-bold text-primary uppercase tracking-wide">
            {formatPlanName(activeSub.planType)}
          </div>

          <div className="text-sm text-muted-foreground mt-1">
            Estado: <span className={`font-medium ${statusColorClass(activeSub.status)}`}>
              {formatStatus(activeSub.status)}
            </span>
          </div>

          {activeSub.status === "trialing" && activeSub.currentPeriodEnd && (
            <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-medium text-sm mb-1">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
                Prueba Gratuita Activa (7 días)
              </div>
              <div className="text-sm text-muted-foreground">
                <p>Te quedan <span className="font-bold text-foreground">{daysUntil(activeSub.currentPeriodEnd)} días</span> de prueba gratuita.</p>
                <p className="mt-1 text-xs opacity-90">El primer cobro iniciará el: <span className="font-semibold">{new Date(activeSub.currentPeriodEnd).toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" })}</span></p>
              </div>
            </div>
          )}

          {activeSub.status === "trial_ended" && (
            <div className="mt-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-medium text-sm mb-1">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                Tu prueba gratuita de 7 días ha terminado
              </div>
              <div className="text-sm text-muted-foreground">
                <p>Para seguir usando los beneficios del plan, suscríbete ahora. Tus datos están seguros y listos.</p>
              </div>
            </div>
          )}

          {(activeSub.status === "past_due" || activeSub.status === "incomplete") && (
            <div className="mt-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-300 dark:border-orange-700 rounded-lg p-3">
              <p className="font-semibold text-orange-800 dark:text-orange-300 text-sm">⚠️ Tu pago no pudo procesarse</p>
              <p className="mt-1 text-sm text-orange-700 dark:text-orange-400">
                Actualiza tu método de pago para recuperar tu plan.
                {activeSub.graceDeadline && (
                  <> Tienes hasta el <span className="font-bold">{new Date(activeSub.graceDeadline).toLocaleDateString("es-MX", { day: "numeric", month: "long" })}</span>.</>
                )}
              </p>
            </div>
          )}

          {(activeSub.status === "canceled" || activeSub.status === "cancelled") && (
            <div className="mt-3 bg-gray-50 dark:bg-gray-900/20 border border-gray-200 dark:border-gray-700 rounded-lg p-3">
              <p className="font-semibold text-gray-700 dark:text-gray-300 text-sm">✖ Suscripción cancelada</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Tu cuenta está en el plan gratuito. La prueba gratis ya fue utilizada y no puede usarse de nuevo.
              </p>
            </div>
          )}

          {activeSub.status === "active" && !activeSub.cancelAtPeriodEnd && activeSub.currentPeriodEnd && (
            <div className="text-sm text-muted-foreground mt-0.5">
              Se renueva el: {new Date(activeSub.currentPeriodEnd).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" })}
            </div>
          )}

          {activeSub.cancelAtPeriodEnd && activeSub.currentPeriodEnd && (
            <div className="mt-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-3">
              <div className="flex items-center gap-2 text-orange-700 dark:text-orange-400 font-medium text-sm mb-1">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                Este periodo no se renueva solo
              </div>
              <div className="text-sm text-muted-foreground">
                <p>
                  Sigues con {isPremium ? "Premium" : "Básico"} hasta el final del periodo.
                  Te quedan <span className="font-bold text-foreground">{daysUntil(activeSub.currentPeriodEnd)} días</span>.
                </p>
                <p className="mt-1 text-xs opacity-90">
                  Para el siguiente mes, entra a la pasarela de pago
                  ({new Date(activeSub.currentPeriodEnd).toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" })}).
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          {(activeSub.status === "active" || activeSub.status === "trialing") &&
            !activeSub.cancelAtPeriodEnd &&
            !activeSub.planType.includes("FREE") && (
              <>
                {isPremium && (
                  <Button
                    variant="outline"
                    onClick={() => onSelectPlan(BASIC_PLAN_TYPE)}
                  >
                    Cambiar a Básico
                  </Button>
                )}

                <Button
                  variant="outline"
                  className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
                  onClick={onRequestCancel}
                >
                  Cancelar Suscripción
                </Button>
              </>
            )}

          {activeSub.status === "trial_ended" && (
            <Button
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
              onClick={() => onSelectPlan(activeSub.planType)}
            >
              Suscribirme ahora
            </Button>
          )}

          {(activeSub.status === "incomplete" || activeSub.status === "past_due") && (
            <Button
              className="bg-orange-600 hover:bg-orange-700 text-white shadow-lg shadow-orange-500/20"
              onClick={() => onSelectPlan(activeSub.planType)}
            >
              Actualizar método de pago
            </Button>
          )}

          {activeSub.cancelAtPeriodEnd && !activeSub.planType.includes("FREE") && (
            <Button
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
              onClick={() => onSelectPlan(activeSub.planType)}
            >
              Renovar en pasarela
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
