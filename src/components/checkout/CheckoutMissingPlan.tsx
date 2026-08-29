"use client";

import { Button } from "@/components/ui/button";

export function CheckoutMissingPlan({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <p className="text-destructive font-medium mb-4">Error: Faltan detalles del plan.</p>
      <Button onClick={onBack}>Volver</Button>
    </div>
  );
}
