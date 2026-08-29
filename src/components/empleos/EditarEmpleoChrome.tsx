"use client";

import { Button } from "@/components/ui/button";
import { CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2 } from "lucide-react";

export function EditarEmpleoLoading() {
  return (
    <div className="flex h-screen items-center justify-center">
      <Loader2 className="animate-spin h-8 w-8 text-primary" />
    </div>
  );
}

export function EditarEmpleoNav({ onBack }: { onBack: () => void }) {
  return (
    <Button
      variant="ghost"
      className="mb-6 pl-0 hover:pl-2 transition-all"
      onClick={onBack}
    >
      <ArrowLeft className="mr-2 h-4 w-4" />
      Volver
    </Button>
  );
}

export function EditarEmpleoHeader() {
  return (
    <CardHeader>
      <CardTitle className="text-2xl font-bold">Editar Oferta de Empleo</CardTitle>
    </CardHeader>
  );
}
