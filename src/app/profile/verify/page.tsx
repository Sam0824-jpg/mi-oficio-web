
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle2, UploadCloud } from "lucide-react";
import Link from "next/link";

export default function VerifyProfilePage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Mock submission
  const handleSubmit = async () => {
    setIsSubmitting(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsSubmitting(false);
    setIsSuccess(true);
  };

  if (isSuccess) {
    return (
      <div className="container mx-auto p-4 max-w-lg min-h-screen flex flex-col justify-center items-center text-center space-y-6">
        <div className="bg-green-100 text-green-600 p-4 rounded-full">
            <CheckCircle2 className="w-12 h-12" />
        </div>
        <h1 className="text-2xl font-bold">Solicitud Enviada</h1>
        <p className="text-muted-foreground">Hemos recibido tus documentos. Revisaremos tu solicitud y te notificaremos cuando tu perfil sea verificado (normalmente en 24-48 horas).</p>
        <Button asChild className="rounded-full">
            <Link href="/profile">Volver al Perfil</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-2xl pb-20">
      <div className="mb-6">
        <Link href="/profile" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" /> Volver
        </Link>
      </div>

      <div className="space-y-6">
        <div>
            <h1 className="text-3xl font-bold tracking-tight">Verificar Perfil</h1>
            <p className="text-muted-foreground mt-2">Sube tu documentación para obtener la insignia de verificación azul y generar mayor confianza.</p>
        </div>

        <Card>
            <CardHeader>
                <CardTitle>Documentación Requerida</CardTitle>
                <CardDescription>Para verificar tu identidad, necesitamos uno de los siguientes documentos vigentes.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center gap-4 hover:bg-muted/50 transition-colors cursor-pointer">
                    <div className="bg-primary/10 p-4 rounded-full text-primary">
                        <UploadCloud className="w-8 h-8" />
                    </div>
                    <div>
                        <p className="font-medium">Subir Identificación Oficial (INE / Pasaporte)</p>
                        <p className="text-xs text-muted-foreground mt-1">PDF, JPG o PNG (Máx 5MB)</p>
                    </div>
                </div>

                <div className="pt-4">
                    <Button onClick={handleSubmit} disabled={isSubmitting} className="w-full rounded-full" size="lg">
                        {isSubmitting ? "Enviando..." : "Enviar Solicitud"}
                    </Button>
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
