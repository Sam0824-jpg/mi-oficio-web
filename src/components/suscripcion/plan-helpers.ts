export type CurrentPlanSub = {
  planType: string;
  status: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd?: boolean;
  graceDeadline?: string | null;
};

export function formatPlanName(plan: string) {
  const map: Record<string, string> = {
    PROFESSIONAL_FREE: "Profesional Gratuito",
    PROFESSIONAL_BASIC: "Profesional Básico",
    PROFESSIONAL_PREMIUM: "Profesional Premium",
    MERCADITO_FREE: "Mercadito Gratuito",
    MERCADITO_BASIC: "Mercadito Gratuito",
    MERCADITO_PLUS: "Mercadito Plus",
    MERCADITO_PREMIUM: "Mercadito Plus",
  };
  return map[plan] || plan.replace(/_/g, " ");
}

export function formatStatus(status: string) {
  const map: Record<string, string> = {
    active: "Activo",
    trialing: "En Prueba Gratuita",
    trial_ended: "Prueba Gratuita Terminada",
    past_due: "Pago Fallido",
    canceled: "Cancelado",
    cancelled: "Cancelado",
    unpaid: "Pago Pendiente",
    incomplete: "Pago Pendiente",
    incomplete_expired: "Expirado",
    paused: "Pausado",
  };
  return map[status] || status;
}

export function statusColorClass(status: string) {
  if (status === "active") return "text-green-600";
  if (status === "trialing") return "text-blue-600";
  if (status === "trial_ended") return "text-amber-600";
  if (
    status === "past_due" ||
    status === "cancelled" ||
    status === "canceled" ||
    status === "unpaid" ||
    status === "incomplete"
  ) {
    return "text-orange-600";
  }
  return "text-yellow-600";
}

export function daysUntil(date: string) {
  return Math.ceil((new Date(date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
}
