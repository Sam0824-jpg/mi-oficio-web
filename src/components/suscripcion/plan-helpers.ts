import { PLAN_PRIORITY } from "@/lib/permissions";

export type CurrentPlanSub = {
  planType: string;
  status: string;
  currentPeriodEnd?: string;
  createdAt?: string;
  cancelAtPeriodEnd?: boolean;
  graceDeadline?: string | null;
};

export function getActiveSubscription(subscriptions?: CurrentPlanSub[] | null): CurrentPlanSub | null {
  if (!subscriptions || subscriptions.length === 0) return null;

  const now = new Date();

  const sorted = [...subscriptions].sort((a, b) => {
    const priorityA = PLAN_PRIORITY[a.planType] || 0;
    const priorityB = PLAN_PRIORITY[b.planType] || 0;
    if (priorityA !== priorityB) return priorityB - priorityA;

    const getStatusScore = (s: string) => {
      if (s === "active" || s === "trialing") return 20;
      if (s === "incomplete") return 10;
      return 0;
    };
    const scoreA = getStatusScore(a.status);
    const scoreB = getStatusScore(b.status);
    if (scoreA !== scoreB) return scoreB - scoreA;

    const dateA = new Date(a.createdAt || 0).getTime();
    const dateB = new Date(b.createdAt || 0).getTime();
    return dateB - dateA;
  });

  const top = sorted[0];
  if (!top) return null;

  if (
    top.status === "active" &&
    top.currentPeriodEnd &&
    new Date(top.currentPeriodEnd) < now
  ) {
    return { ...top, status: "past_due" };
  }

  if (
    top.status === "trialing" &&
    top.currentPeriodEnd &&
    new Date(top.currentPeriodEnd) < now
  ) {
    return { ...top, status: "trial_ended" };
  }

  return top;
}

export function getRelevantPlan(subscriptions?: CurrentPlanSub[] | null) {
  const PAID_STATUSES = ["active", "trialing", "incomplete", "past_due", "canceled", "cancelled", "unpaid"];

  const paidSub = subscriptions?.find((s) =>
    PAID_STATUSES.includes(s.status) &&
    s.planType.includes("PROFESSIONAL") &&
    !s.planType.includes("FREE")
  );

  if (paidSub) {
    return paidSub.planType;
  }

  return "PROFESSIONAL_FREE";
}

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
