import { featureGone } from "@/lib/feature-paused";

// Mercadito está en pausa hasta una actualización futura. La implementación
// anterior está en el historial de git.

export async function POST() {
  return featureGone();
}
