/**
 * Comprueba de forma afirmativa que un objeto de sesión representa a un usuario
 * autenticado.
 *
 * El middleware usaba `!!req.auth`, que solo mira si el objeto existe. Auth.js
 * puede devolver un objeto poblado con un campo `error` cuando la sesión no se
 * pudo resolver, y en ese caso la comprobación por existencia da `true` y la
 * ruta protegida se abre (GHSA-8fpg-xm3f-6cx3). Aquí se exige lo contrario: que
 * haya una identidad de usuario y que no venga marcado ningún error.
 *
 * Se acepta `id` o `email` como identidad porque el callback de sesión rellena
 * `id` desde `token.sub`, y no conviene que la puerta dependa de que ese claim
 * concreto esté presente.
 */
export function hasValidSession(auth: unknown): boolean {
  if (!auth || typeof auth !== "object") return false;

  const session = auth as { user?: unknown; error?: unknown };
  if (session.error) return false;

  if (!session.user || typeof session.user !== "object") return false;

  const user = session.user as { id?: unknown; email?: unknown };
  const hasId = typeof user.id === "string" && user.id.trim() !== "";
  const hasEmail = typeof user.email === "string" && user.email.trim() !== "";

  return hasId || hasEmail;
}
