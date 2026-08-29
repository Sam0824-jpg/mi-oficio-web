"use client";

import { Button } from "@/components/ui/button";
import { ArrowLeft, CreditCard } from "lucide-react";

export function SuscripcionHeader({ onBack }: { onBack: () => void }) {
  return (
    <div className="mb-8 flex items-center gap-4">
      <Button variant="ghost" size="icon" onClick={onBack}>
        <ArrowLeft className="h-5 w-5" />
      </Button>
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <CreditCard className="h-6 w-6 text-primary" />
          Mi Suscripción
        </h1>
        <p className="text-muted-foreground text-sm">Gestiona tu plan y accede a mejores características</p>
      </div>
    </div>
  );
}
