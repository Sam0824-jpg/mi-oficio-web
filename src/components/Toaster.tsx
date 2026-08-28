"use client";

import { useEffect, useState } from "react";
import { dismiss, subscribeToasts, type ToastItem } from "@/lib/toast";
import { cn } from "@/lib/utils";

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => subscribeToasts(setItems), []);

  if (items.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed top-20 left-1/2 z-[200] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 flex-col gap-2"
      aria-live="polite"
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={cn(
            "pointer-events-auto rounded-xl border px-4 py-3 text-left text-sm shadow-lg",
            item.variant === "error"
              ? "border-destructive/30 bg-destructive text-destructive-foreground"
              : "border-border bg-background text-foreground"
          )}
          onClick={() => dismiss(item.id)}
        >
          {item.message}
        </button>
      ))}
    </div>
  );
}
