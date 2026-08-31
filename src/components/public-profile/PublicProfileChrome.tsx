"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Briefcase } from "lucide-react";
import Link from "next/link";

export function PublicProfileLoading() {
  return (
    <div className="container mx-auto p-8 max-w-4xl flex justify-center items-center min-h-[50vh]">
      <div className="animate-pulse text-muted-foreground">Cargando perfil público...</div>
    </div>
  );
}

export function PublicProfileError({ error }: { error: string }) {
  return (
    <div className="container mx-auto p-8 max-w-4xl text-center">
      <p className="text-destructive mb-4">{error}</p>
      <Button asChild>
        <Link href="/">Volver al Inicio</Link>
      </Button>
    </div>
  );
}

export function PublicProfileNav({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center mb-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/" className="flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" /> Volver
        </Link>
      </Button>
      {children}
    </div>
  );
}

export function PublicProfileIncomplete() {
  return (
    <Card className="rounded-3xl border-dashed">
      <CardContent className="p-12 text-center text-muted-foreground">
        <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-20" />
        <p>Este profesional aún no ha completado la información de su negocio.</p>
      </CardContent>
    </Card>
  );
}
