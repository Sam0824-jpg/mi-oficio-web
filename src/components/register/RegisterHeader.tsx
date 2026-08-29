"use client";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

const COPY: Record<1 | 2 | 3, { title: string; description: string }> = {
  1: { title: "Crear Cuenta", description: "Ingresa tus datos o usa Google para comenzar" },
  2: { title: "Elige tu Perfil", description: "¿Cómo te gustaría usar la plataforma?" },
  3: { title: "Planes Profesionales", description: "Selecciona el plan ideal para ti" },
};

export function RegisterHeader({
  step,
  canGoBack,
  backDisabled,
  onBack,
}: {
  step: 1 | 2 | 3;
  canGoBack: boolean;
  backDisabled: boolean;
  onBack: () => void;
}) {
  const copy = COPY[step];

  return (
    <CardHeader className="space-y-1">
      <div className="flex justify-center mb-4">
        <Image src="/3.png" alt="FyNe Logo" width={60} height={60} className="object-contain dark:invert" />
      </div>

      {canGoBack && (
        <Button
          variant="ghost"
          size="sm"
          className="absolute left-4 top-4"
          onClick={onBack}
          disabled={backDisabled}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Volver
        </Button>
      )}

      <CardTitle className="text-2xl font-bold text-center pt-2">{copy.title}</CardTitle>
      <CardDescription className="text-center">{copy.description}</CardDescription>
    </CardHeader>
  );
}
