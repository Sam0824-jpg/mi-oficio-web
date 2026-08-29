"use client";

import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export function SuscripcionLoading() {
  return (
    <div className="container mx-auto flex items-center justify-center min-h-[60vh]">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );
}

export function SuscripcionError({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="container mx-auto p-8 text-center max-w-md">
      <p className="text-red-500 mb-4">{error}</p>
      <Button onClick={onRetry}>Reintentar</Button>
    </div>
  );
}
