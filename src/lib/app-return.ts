const APP_PATHS = ["suscripcion", "login", "verify-email"] as const;

export type AppReturnPath = (typeof APP_PATHS)[number];

/** El cliente móvil pide volver a la app. No se acepta otra URL. */
export function isAppClient(value: string | null | undefined) {
  return value === "app";
}

/**
 * Enlace fijo `fyne://`. La ruta sale de una lista cerrada para que un
 * parámetro del correo o del checkout no pueda abrir otro esquema.
 */
export function appReturnHref(path: AppReturnPath, params?: Record<string, string>) {
  const url = new URL(`fyne://${path}`);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (/^[a-z0-9_-]{1,40}$/i.test(key) && value) {
      url.searchParams.set(key, value);
    }
  }
  return url.toString();
}
