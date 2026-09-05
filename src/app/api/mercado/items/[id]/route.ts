import { featureGone } from "@/lib/feature-paused";

// Mercadito está en pausa hasta una actualización futura. La implementación
// anterior está en el historial de git; al retomarla, el PUT necesita un
// esquema Zod que excluya `status` en lugar de pasar el cuerpo crudo.

export async function PUT() {
  return featureGone();
}

export async function DELETE() {
  return featureGone();
}
