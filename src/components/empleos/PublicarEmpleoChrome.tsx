"use client";

import { Button } from "@/components/ui/button";
import { CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

export function PublicarEmpleoNav({ onBack }: { onBack: () => void }) {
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

export function PublicarEmpleoHeader() {
  return (
    <CardHeader>
      <CardTitle className="text-2xl font-bold">Publicar Oferta de Empleo</CardTitle>
    </CardHeader>
  );
}
