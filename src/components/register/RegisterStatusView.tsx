"use client";

import { Loader2 } from "lucide-react";

export function RegisterError({ error }: { error: string }) {
  return (
    <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md text-center">
      {error}
    </div>
  );
}

export function RegisterPlanLoading() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground animate-pulse">
      <Loader2 className="h-12 w-12 animate-spin mb-4 text-primary" />
      <p className="text-lg">Procesando selección de plan...</p>
      <p className="text-sm opacity-70">Esto solo tomará un momento</p>
    </div>
  );
}
