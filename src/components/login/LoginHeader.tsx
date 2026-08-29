"use client";

import Image from "next/image";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function LoginHeader() {
  return (
    <CardHeader className="space-y-1">
      <div className="flex justify-center mb-4">
        <Image src="/3.png" alt="FyNe Logo" width={80} height={80} className="object-contain dark:invert" />
      </div>
      <CardTitle className="text-2xl font-bold text-center">Iniciar Sesión</CardTitle>
      <CardDescription className="text-center">
        Ingresa tus credenciales para acceder
      </CardDescription>
    </CardHeader>
  );
}
