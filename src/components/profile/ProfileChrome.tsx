"use client";

import { Button } from "@/components/ui/button";
import { Briefcase } from "lucide-react";

export function ProfileLoading({ isJustSubscribed }: { isJustSubscribed: boolean }) {
  return (
    <div className="container mx-auto p-8 max-w-4xl flex justify-center items-center min-h-[50vh]">
      <div className="animate-pulse text-muted-foreground flex flex-col items-center gap-2">
        {isJustSubscribed ? (
          <>
            <Briefcase className="h-8 w-8 text-primary animate-bounce" />
            <span className="text-lg font-medium text-primary">Activando membresía...</span>
          </>
        ) : (
          "Cargando perfil..."
        )}
      </div>
    </div>
  );
}

export function ProfileError({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="container mx-auto p-8 max-w-4xl text-center">
      <p className="text-destructive mb-4">{error}</p>
      <Button onClick={onRetry}>Reintentar</Button>
    </div>
  );
}

export function ProfileHeader() {
  return (
    <div className="flex items-center gap-4 w-full">
      <div className="w-full">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight">Mi Perfil</h1>
        </div>
        <p className="text-muted-foreground">Gestiona tu información personal y profesional</p>
      </div>
    </div>
  );
}
