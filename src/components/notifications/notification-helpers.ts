export function getNotificationIcon(type: string) {
  switch (type) {
    case "TRIAL_ENDING":
      return "⏰";
    case "PAYMENT_SUCCESS":
      return "💳";
    case "VERIFICATION_APPROVED":
      return "✅";
    case "DEMAND_REQUEST":
      return "📣";
    case "DEMAND_ACCEPTED":
      return "🎉";
    default:
      return "📬";
  }
}

export function formatNotificationDate(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Ahora mismo";
  if (diffMins < 60) return `Hace ${diffMins} min`;
  if (diffHours < 24) return `Hace ${diffHours}h`;
  if (diffDays < 7) return `Hace ${diffDays} días`;

  return date.toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

export function getActionButtonText(type: string) {
  switch (type) {
    case "NEW_MESSAGE":
      return "Ver mensajes";
    case "NEW_APPLICATION":
      return "Ver solicitudes";
    case "APPLICATION_STATUS":
      return "Ver mis postulaciones";
    case "NEW_JOB":
      return "Ver empleos";
    case "SERVICE_REQUEST":
      return "Gestionar solicitudes";
    case "REQUEST_REJECTED":
      return "Buscar otros profesionales";
    case "APPOINTMENT_REMINDER":
      return "Ver mi agenda";
    case "TRIAL_ENDING":
      return "Gestionar mi plan";
    case "PAYMENT_SUCCESS":
      return "Ver mi suscripción";
    case "VERIFICATION_APPROVED":
      return "Ver mi perfil";
    case "NEW_POST":
      return "Ver publicación";
    case "RATE_REMINDER":
      return "Calificar";
    case "DEMAND_ACCEPTED":
      return "Ver respuestas";
    default:
      return "Ver detalles";
  }
}

export function getDemandRequestId(link: string | null): number | null {
  if (!link) return null;
  try {
    const url = new URL(link, window.location.origin);
    const id = url.searchParams.get("demandRequestId");
    return id ? parseInt(id) : null;
  } catch {
    return null;
  }
}

export function getDemandOficioId(link: string | null): number | null {
  if (!link) return null;
  try {
    const url = new URL(link, window.location.origin);
    const id = url.searchParams.get("oficioId");
    return id ? parseInt(id) : null;
  } catch {
    return null;
  }
}
