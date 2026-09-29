/**
 * En la API clover (2025-12-15) Stripe quitó `invoice.payment_intent`.
 * El client_secret del cobro vive en `confirmation_secret` y hay que
 * pedirlo con expand. Un cupón del 100% deja la factura en $0 y no
 * genera ni PaymentIntent ni confirmation_secret.
 */

type InvoiceLike = {
  amount_due?: number | null;
  amount_remaining?: number | null;
  total?: number | null;
  status?: string | null;
  paid?: boolean | null;
  confirmation_secret?: { client_secret?: string | null } | null;
  payment_intent?: { client_secret?: string | null; status?: string | null } | string | null;
  payments?: {
    data?: Array<{
      payment?: { payment_intent?: { status?: string | null } | string };
    }>;
  };
};

function asInvoice(value: unknown): InvoiceLike | null {
  if (!value || typeof value !== "object") return null;
  return value as InvoiceLike;
}

/** Client secret para el Payment Element: clover usa confirmation_secret. */
export function invoiceClientSecret(invoice: unknown): string | null {
  const inv = asInvoice(invoice);
  if (!inv) return null;
  const secret = inv.confirmation_secret?.client_secret;
  if (typeof secret === "string" && secret.length > 0) return secret;
  const pi = inv.payment_intent;
  if (pi && typeof pi === "object" && typeof pi.client_secret === "string" && pi.client_secret.length > 0) {
    return pi.client_secret;
  }
  return null;
}

export function readInvoiceAmountDue(invoice: unknown): number | null {
  const inv = asInvoice(invoice);
  if (!inv) return null;
  if (typeof inv.amount_due === "number") return inv.amount_due;
  if (typeof inv.amount_remaining === "number") return inv.amount_remaining;
  if (typeof inv.total === "number") return inv.total;
  return null;
}

export function isZeroAmountInvoice(invoice: unknown): boolean {
  const inv = asInvoice(invoice);
  if (!inv) return false;
  return inv.amount_due === 0 || inv.total === 0 || inv.amount_remaining === 0;
}

export function isPaidInvoice(invoice: unknown): boolean {
  const inv = asInvoice(invoice);
  if (!inv) return false;
  return inv.status === "paid" || inv.paid === true;
}

export function paymentIntentStatus(invoice: unknown): string | undefined {
  const inv = asInvoice(invoice);
  if (!inv) return undefined;
  const payments = inv.payments?.data;
  if (Array.isArray(payments)) {
    for (const row of payments) {
      const pi = row?.payment?.payment_intent;
      if (pi && typeof pi === "object" && typeof pi.status === "string") return pi.status;
    }
  }
  const pi = inv.payment_intent;
  if (pi && typeof pi === "object" && typeof pi.status === "string") return pi.status;
  return undefined;
}

/** Factura $0 (cupón 100%), ya pagada, o con PaymentIntent en curso. */
export function isEffectivelyPaidInvoice(invoice: unknown): boolean {
  if (isZeroAmountInvoice(invoice) || isPaidInvoice(invoice)) return true;
  const status = paymentIntentStatus(invoice);
  return status === "succeeded" || status === "processing";
}
