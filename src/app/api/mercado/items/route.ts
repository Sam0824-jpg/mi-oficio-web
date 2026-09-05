import { featureGone } from "@/lib/feature-paused";

// Mercadito está en pausa hasta una actualización futura. La implementación
// anterior está en el historial de git; al retomarla hay que rehacer el GET con
// paginación por cursor y un `select` explícito en `subscriptions`, que era lo
// que filtraba `stripeCustomerId` sin pedir sesión, y validar el cuerpo del
// POST con Zod en lugar de leer `req.json()` crudo.

export async function GET() {
  return featureGone();
}

export async function POST() {
  return featureGone();
}
