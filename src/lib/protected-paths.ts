/**
 * Rutas que exigen sesión. El middleware y las pruebas leen la misma lista
 * para no volver a dejar una pantalla “dentro” y otra “fuera”.
 */

const SESSION_PREFIXES = [
  "/publicar",
  "/messages",
  "/agenda",
  "/suscripcion",
  "/checkout",
  "/mis-postulaciones",
  "/notifications",
  "/saved",
  "/following",
] as const;

export function isPublicProfilePath(pathname: string): boolean {
  return /^\/profile\/\d+\/?$/.test(pathname);
}

export function requiresSession(pathname: string): boolean {
  if (SESSION_PREFIXES.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    return true;
  }
  return pathname.startsWith("/profile") && !isPublicProfilePath(pathname);
}
