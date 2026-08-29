"use client";

import { Loader2, ShieldCheck, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CheckoutPaymentPanel({
  errorMessage,
  ready,
  onRetry,
  children,
}: {
  errorMessage: string;
  ready: boolean;
  onRetry: () => void;
  children: React.ReactNode;
}) {
  if (errorMessage) {
    return (
      <div className="bg-background rounded-3xl border border-border shadow-xl p-8 text-center flex flex-col items-center justify-center min-h-[400px]">
        <div className="h-16 w-16 bg-red-50 dark:bg-red-950/30 text-red-500 rounded-2xl flex items-center justify-center mb-6">
          <ShieldCheck className="h-8 w-8" />
        </div>
        <h3 className="text-xl font-bold mb-3">Error de Inicialización</h3>
        <p className="text-muted-foreground mb-8 max-w-sm text-sm leading-relaxed">{errorMessage}</p>
        <Button size="lg" onClick={onRetry} className="rounded-xl">
          Reintentar
        </Button>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-muted-foreground">
        <div className="relative">
          <div className="h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-foreground/30" />
          </div>
        </div>
        <p className="text-sm font-medium mt-4">Preparando pasarela de pago...</p>
        <p className="text-xs text-muted-foreground/60 mt-1">Esto puede tardar unos segundos</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Método de pago</h2>
        <p className="text-sm text-muted-foreground mt-1">Ingresa los datos de tu tarjeta de débito o crédito</p>
      </div>

      {children}

      <div className="flex items-center justify-center gap-4 pt-2">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground/50">
          <Lock className="h-3 w-3" />
          <span>SSL 256-bits</span>
        </div>
        <div className="h-3 w-px bg-border/50" />
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground/50">
          <ShieldCheck className="h-3 w-3" />
          <span>Stripe Secure</span>
        </div>
      </div>
    </div>
  );
}
