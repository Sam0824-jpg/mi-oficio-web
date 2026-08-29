"use client";

import { Button } from "@/components/ui/button";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Briefcase, Loader2 } from "lucide-react";

export function CompleteProfileLoading() {
  return (
    <div className="flex justify-center items-center h-screen">
      <Loader2 className="animate-spin" />
    </div>
  );
}

export function CompleteProfileNav({ onBack }: { onBack: () => void }) {
  return (
    <Button variant="ghost" className="mb-4" onClick={onBack}>
      <ArrowLeft className="mr-2 h-4 w-4" /> Volver
    </Button>
  );
}

export function CompleteProfileHeader({ isMercadito }: { isMercadito: boolean }) {
  return (
    <CardHeader>
      <CardTitle className="text-2xl flex items-center gap-2">
        <Briefcase className="h-6 w-6 text-primary" />
        {isMercadito ? "Completar Perfil Mercadito" : "Completar Perfil Profesional"}
      </CardTitle>
      <CardDescription>
        Configura la información visible para tus clientes.
      </CardDescription>
    </CardHeader>
  );
}
