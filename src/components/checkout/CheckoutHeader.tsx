"use client";

import { ArrowLeft, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";

export function CheckoutHeader({ onBack }: { onBack: () => void }) {
  return (
    <div className="w-full py-4 px-4 md:px-8 flex items-center justify-between border-b border-border/40 bg-background/80 backdrop-blur-md sticky top-0 z-50">
      <Button
        variant="ghost"
        onClick={onBack}
        className="group flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm font-medium pl-0 hover:bg-transparent transition-colors"
      >
        <div className="h-8 w-8 rounded-full bg-muted/80 flex items-center justify-center group-hover:bg-muted transition-colors">
          <ArrowLeft className="h-4 w-4" />
        </div>
        <span className="hidden sm:inline">Volver</span>
      </Button>

      <div className="flex items-center gap-2">
        <div className="relative w-6 h-6">
          <Image src="/3.png" alt="FyNe" fill className="object-contain dark:invert" />
        </div>
        <span className="font-bold text-sm tracking-tight">FyNe</span>
      </div>

      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 text-xs font-medium text-emerald-700 dark:text-emerald-400">
        <Lock className="h-3 w-3" />
        <span className="hidden sm:inline">Pago Seguro</span>
        <span className="sm:hidden">SSL</span>
      </div>
    </div>
  );
}
