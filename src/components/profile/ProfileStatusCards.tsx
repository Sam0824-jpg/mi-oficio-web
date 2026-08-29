"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Briefcase, CreditCard, Store } from "lucide-react";

interface IncompleteSub {
  planType: string;
  status: string;
}

interface ProfileStatusCardsProps {
  selectedSub: IncompleteSub | null;
  isStatusActive: boolean;
  isMercaditoUser: boolean;
  role?: string;
  optimisticPlan: string | null;
  activePlan: string;
  oficiosCount: number;
}

function checkoutHref(planType: string) {
  const priceId =
    planType === "PROFESSIONAL_BASIC" ? process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_BASIC :
    planType === "PROFESSIONAL_PREMIUM" ? process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM :
    planType === "MERCADITO_PLUS" ? process.env.NEXT_PUBLIC_STRIPE_PRICE_MERCADITO_PLUS : "";
  return `/checkout?priceId=${priceId}&planType=${planType}`;
}

export function ProfileStatusCards({
  selectedSub,
  isStatusActive,
  isMercaditoUser,
  role,
  optimisticPlan,
  activePlan,
  oficiosCount,
}: ProfileStatusCardsProps) {
  const showIncompletePay = !!(selectedSub && selectedSub.status === "incomplete" && !isStatusActive);
  const showCompleteProfile = (
    (role === "OWNER" || !!optimisticPlan || isMercaditoUser || activePlan.includes("BASIC") || activePlan.includes("PREMIUM"))
    && oficiosCount === 0
    && (isStatusActive || !!optimisticPlan)
  );

  if (!showIncompletePay && !showCompleteProfile) return null;

  return (
    <>
      {showIncompletePay && selectedSub && (
        <Card className="rounded-3xl border-red-200 bg-red-50 dark:bg-red-900/10 dark:border-red-900/30 mb-8">
          <CardContent className="p-6 flex flex-col items-center text-center gap-4">
            <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-full text-red-600 dark:text-red-500">
              <CreditCard className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-red-700 dark:text-red-400">
                Pago de Suscripción Pendiente
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto mt-1">
                Tu suscripción al plan <strong>{selectedSub.planType.split("_")[0]} {selectedSub.planType.split("_")[1]}</strong> está incompleta.
                <br />Realiza el pago para activar tu cuenta y beneficios.
              </p>
            </div>
            <Button className="rounded-full bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/20 px-8" asChild>
              <Link href={checkoutHref(selectedSub.planType)}>
                Completar Pago
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {showCompleteProfile && (
        <Card className="rounded-3xl border-yellow-200 bg-yellow-50 dark:bg-yellow-900/10 dark:border-yellow-900/30">
          <CardContent className="p-6 flex flex-col items-center text-center gap-4">
            <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-full text-yellow-700 dark:text-yellow-500">
              {isMercaditoUser ? <Store className="h-6 w-6" /> : <Briefcase className="h-6 w-6" />}
            </div>
            <div>
              <h3 className="font-bold text-lg">
                {isMercaditoUser ? "¡Tu Mercadito está Activo!" : "¡Membresía Activa! - Completa tu Perfil"}
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto mt-1">
                {isMercaditoUser
                  ? "Tu pago fue exitoso. Ahora configura tu tienda para empezar a vender."
                  : "Tu pago se procesó correctamente. Ahora registra los datos de tu servicio para aparecer en búsquedas."}
              </p>
            </div>
            <Button className="rounded-full" asChild>
              <Link href="/profile/complete">
                {isMercaditoUser ? "Completar Perfil de Mercadito" : "Completar Perfil de Negocio"}
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </>
  );
}
