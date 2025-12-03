import { PrismaClient } from "@/generated/prisma"; // ✅ CORREGIDO: Importa desde la ruta generada

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

/**
 * Devuelve la instancia de PrismaClient.
 * Reutiliza la misma instancia en desarrollo para evitar múltiples conexiones.
 */
export const getPrisma = (): PrismaClient => {
  if (process.env.NODE_ENV === "production") {
    // En producción siempre creamos una nueva instancia
    return new PrismaClient({ log: ["query"] });
  }

  // En desarrollo, reutilizamos la instancia global
  if (!globalThis.prisma) {
    globalThis.prisma = new PrismaClient({ log: ["query"] });
  }

  return globalThis.prisma;
};