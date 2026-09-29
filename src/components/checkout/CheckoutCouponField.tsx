"use client";

import { Loader2, ShieldCheck, Check, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type CouponMessage = { type: "success" | "error"; text: string };

export function CheckoutCouponField({
  couponCode,
  couponMessage,
  isVerifying,
  onCodeChange,
  onApply,
}: {
  couponCode: string;
  couponMessage: CouponMessage | null;
  isVerifying: boolean;
  onCodeChange: (value: string) => void;
  onApply: () => void;
}) {
  const applied = couponMessage?.type === "success";

  return (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Código de descuento"
            className="pl-9 h-10 bg-muted/30 border-border/60 rounded-xl text-sm focus-visible:ring-1 focus-visible:ring-foreground/20"
            value={couponCode}
            onChange={(e) => onCodeChange(e.target.value)}
            disabled={isVerifying || applied}
          />
        </div>
        <Button
          variant="outline"
          onClick={onApply}
          disabled={!couponCode || isVerifying || applied}
          className="rounded-xl h-10 px-5 text-sm font-medium"
        >
          {isVerifying ? <Loader2 className="h-4 w-4 animate-spin" /> : "Aplicar"}
        </Button>
      </div>
      {couponMessage && (
        <div className={`text-sm flex items-center gap-2 px-3 py-2 rounded-lg ${
          couponMessage.type === "success"
            ? "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50"
            : "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50"
        }`}>
          {couponMessage.type === "success" ? <Check className="h-4 w-4 shrink-0" /> : <ShieldCheck className="h-4 w-4 shrink-0" />}
          <span>{couponMessage.text}</span>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        El cupón se aplica a este mes. El próximo cobro vuelves a esta pasarela y lo escribes otra vez.
      </p>
    </div>
  );
}
