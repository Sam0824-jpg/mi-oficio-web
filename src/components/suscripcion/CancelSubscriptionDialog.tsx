"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CancelSubscriptionDialog({
  open,
  cancelSuccess,
  isCancelling,
  onClose,
  onConfirm,
}: {
  open: boolean;
  cancelSuccess: boolean;
  isCancelling: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-background rounded-xl max-w-md w-full p-6 shadow-xl">
        {!cancelSuccess ? (
          <>
            <h3 className="text-lg font-bold text-red-600 mb-2">¿Estás seguro?</h3>
            <p className="text-muted-foreground mb-4">
              Si cancelas ahora, mantendrás tus beneficios hasta el final del periodo actual. Después de eso, tu cuenta pasará al plan gratuito y perderás características exclusivas.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={onClose} disabled={isCancelling}>
                Volver
              </Button>
              <Button variant="destructive" onClick={onConfirm} disabled={isCancelling}>
                {isCancelling ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Sí, Cancelar
              </Button>
            </div>
          </>
        ) : (
          <div className="text-center py-4">
            <div className="mx-auto w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
            </div>
            <h3 className="text-lg font-medium">Suscripción Cancelada</h3>
            <p className="text-muted-foreground mt-2">Tu baja ha sido programada. La página se recargará...</p>
          </div>
        )}
      </div>
    </div>
  );
}
