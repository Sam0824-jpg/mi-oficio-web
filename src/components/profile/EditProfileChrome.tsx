"use client";

import { Button } from "@/components/ui/button";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Briefcase, Loader2 } from "lucide-react";

export function EditProfileLoading() {
  return (
    <div className="flex justify-center items-center h-screen">
      <Loader2 className="animate-spin" />
    </div>
  );
}

export function EditProfileNav({ onBack }: { onBack: () => void }) {
  return (
    <Button variant="ghost" className="mb-4" onClick={onBack}>
      <ArrowLeft className="mr-2 h-4 w-4" /> Volver
    </Button>
  );
}

export function EditProfileHeader() {
  return (
    <CardHeader>
      <CardTitle className="text-2xl flex items-center gap-2">
        <Briefcase className="h-6 w-6 text-primary" /> Editar Perfil Profesional
      </CardTitle>
      <CardDescription>
        Actualiza los datos de tu negocio.
      </CardDescription>
    </CardHeader>
  );
}
