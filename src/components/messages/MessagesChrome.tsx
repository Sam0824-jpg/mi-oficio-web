"use client";

import { Loader2 } from "lucide-react";

export function MessagesLoading() {
  return (
    <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );
}

export function MessagesEmptyPane() {
  return (
    <div className="h-full flex items-center justify-center text-muted-foreground">
      Selecciona una conversación para comenzar
    </div>
  );
}
