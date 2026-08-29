"use client";

import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ResetPasswordHeader() {
  return (
    <CardHeader className="text-center pb-2">
      <CardTitle className="text-2xl font-bold">Crear Nueva Contraseña</CardTitle>
      <CardDescription>
        Tu identidad ha sido verificada. Ingresa tu nueva credencial.
      </CardDescription>
    </CardHeader>
  );
}
