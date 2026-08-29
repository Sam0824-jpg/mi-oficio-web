"use client";

import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { KeyRound } from "lucide-react";

export function ForgotPasswordHeader() {
  return (
    <CardHeader className="space-y-1 text-center pb-2">
      <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4 text-primary">
        <KeyRound size={32} />
      </div>
      <CardTitle className="text-2xl font-bold tracking-tight">Recuperar Contraseña</CardTitle>
      <CardDescription className="text-base text-gray-500">
        Ingresa tu correo y te enviaremos las instrucciones.
      </CardDescription>
    </CardHeader>
  );
}
