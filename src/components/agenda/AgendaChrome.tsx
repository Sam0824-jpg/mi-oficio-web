"use client";

import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";

export function AgendaLoading() {
  return (
    <div className="flex justify-center items-center h-screen bg-background">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );
}

export function AgendaError({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="min-h-screen bg-secondary/5 pb-20">
      <AgendaHeader />
      <div className="container mx-auto p-4 md:p-8 max-w-6xl text-center space-y-3">
        <p className="text-muted-foreground">No se pudo cargar la agenda.</p>
        {onRetry && (
          <Button variant="outline" onClick={onRetry}>
            Reintentar
          </Button>
        )}
      </div>
    </div>
  );
}

export function AgendaHeader() {
  return (
    <div className="bg-background border-b px-4 pt-8 pb-12 md:px-8 md:pt-10 md:pb-16 shadow-sm relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />

      <div className="container mx-auto max-w-6xl relative z-10">
        <div className="flex items-center gap-4 mb-2">
          <Button variant="outline" size="icon" className="h-10 w-10 rounded-full bg-background/50 backdrop-blur border-border hover:bg-secondary" asChild>
            <Link href="/profile"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
              Agenda
            </h1>
            <p className="text-muted-foreground text-sm md:text-base font-medium">
              Gestiona tu tiempo profesional
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
