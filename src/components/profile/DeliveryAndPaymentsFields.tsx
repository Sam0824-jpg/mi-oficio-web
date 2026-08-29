"use client";

import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Home } from "lucide-react";

const PAYMENT_METHODS = [
  "Efectivo",
  "Transferencia Bancaria",
  "Tarjeta de Crédito/Débito",
  "Cheque",
] as const;

export type DeliveryAndPayments = {
  servicioDomicilio: boolean;
  paymentMethods: string[];
  factura: boolean;
  aceptaVales: boolean;
};

export function DeliveryAndPaymentsFields({
  servicioDomicilio,
  paymentMethods,
  factura,
  aceptaVales,
  domicilioLabel = "Ofrezco Servicio a Domicilio",
  onChange,
}: DeliveryAndPayments & {
  domicilioLabel?: string;
  onChange: (patch: Partial<DeliveryAndPayments>) => void;
}) {
  const togglePaymentMethod = (method: string) => {
    if (paymentMethods.includes(method)) {
      onChange({ paymentMethods: paymentMethods.filter((m) => m !== method) });
    } else {
      onChange({ paymentMethods: [...paymentMethods, method] });
    }
  };

  return (
    <>
      <div className="flex items-center space-x-2 border p-4 rounded-lg bg-secondary/10">
        <Switch
          id="servicio-domicilio"
          checked={servicioDomicilio}
          onCheckedChange={(checked: boolean) => onChange({ servicioDomicilio: checked })}
        />
        <Label htmlFor="servicio-domicilio" className="flex items-center gap-2 cursor-pointer">
          <Home className="h-4 w-4" /> {domicilioLabel}
        </Label>
      </div>

      <div className="space-y-4 border p-4 rounded-lg bg-secondary/10">
        <Label className="text-sm font-medium">Información Financiera</Label>

        <div className="flex flex-col gap-4">
          <div className="space-y-0">
            <Label className="text-xs text-muted-foreground block mb-2 font-bold px-1 uppercase tracking-wider">Métodos de Pago</Label>
            <div className="flex flex-col">
              {PAYMENT_METHODS.map((method) => (
                <div key={method} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
                  <Label htmlFor={`pay-${method}`} className="text-sm font-medium cursor-pointer text-foreground flex-1">{method}</Label>
                  <Switch
                    id={`pay-${method}`}
                    checked={paymentMethods.includes(method)}
                    onCheckedChange={() => togglePaymentMethod(method)}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t pt-4">
            <div className="space-y-0.5">
              <Label htmlFor="factura" className="text-sm font-medium cursor-pointer">¿Emites Factura?</Label>
              <p className="text-xs text-muted-foreground">Indica si tu negocio emite facturas.</p>
            </div>
            <Switch
              id="factura"
              checked={factura}
              onCheckedChange={(checked: boolean) => onChange({ factura: checked })}
            />
          </div>

          <div className="flex items-center justify-between border-t pt-4">
            <div className="space-y-0.5">
              <Label htmlFor="aceptaVales" className="text-sm font-medium cursor-pointer">¿Aceptas vales de despensa?</Label>
              <p className="text-xs text-muted-foreground">Indica si aceptas vales de despensa como método de pago.</p>
            </div>
            <Switch
              id="aceptaVales"
              checked={aceptaVales}
              onCheckedChange={(checked: boolean) => onChange({ aceptaVales: checked })}
            />
          </div>
        </div>
      </div>
    </>
  );
}
