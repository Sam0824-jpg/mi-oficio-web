import { featureGone } from "@/lib/feature-paused";

// Mercadito está en pausa hasta una actualización futura. La implementación
// anterior está en el historial de git; al retomarla, el límite de productos
// por plan debe comprobarse dentro de una transacción.

export async function POST() {
  return featureGone();
}
