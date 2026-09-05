/**
 * Validación de los enlaces que un profesional guarda en su perfil.
 *
 * Estos campos se pintan en `href` en el perfil público, así que aceptar
 * cualquier cadena permitía guardar `javascript:...` y ejecutar código en
 * nuestro origen en el navegador de cualquier visitante que pulsara el icono.
 * El logo y la galería ya pasaban por `isCloudinaryUrl()`; esto es el
 * equivalente para los enlaces externos.
 *
 * La validación se aplica en dos sitios a propósito: al guardar, para que no
 * entren valores nuevos, y al pintar, porque en la base de datos ya puede
 * haber filas escritas antes de esto.
 */

export type ExternalUrlKind = "facebook" | "instagram" | "whatsapp" | "maps";

const ALLOWED_HOSTS: Record<ExternalUrlKind, readonly string[]> = {
  facebook: ["facebook.com", "fb.com", "fb.me", "messenger.com"],
  instagram: ["instagram.com", "instagr.am"],
  whatsapp: ["wa.me", "whatsapp.com"],
  maps: ["google.com", "goo.gl", "app.goo.gl", "waze.com", "openstreetmap.org"],
};

export const HOST_LABEL: Record<ExternalUrlKind, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  maps: "Google Maps",
};

const MAX_LENGTH = 500;

/**
 * Devuelve la URL normalizada a https, o `null` si no es un enlace aceptable
 * para ese campo. Nunca lanza.
 */
export function safeExternalUrl(value: unknown, kind: ExternalUrlKind): string | null {
  if (typeof value !== "string") return null;

  const raw = value.trim();
  if (!raw || raw.length > MAX_LENGTH) return null;

  // Mucha gente escribe "instagram.com/mi-negocio" sin esquema, así que lo
  // añadimos nosotros. Antes hay que descartar cualquier otro esquema: se
  // comprueba con ":" y no con "://" porque "javascript:alert(1)" tampoco
  // lleva barras, y sin este paso acabaría convertido en algo que parece una
  // URL válida.
  let candidate: string;
  if (/^https?:\/\//i.test(raw)) {
    candidate = raw;
  } else if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
    return null;
  } else {
    candidate = `https://${raw}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;

  // "https://facebook.com@evil.com" tiene como host evil.com. El allowlist ya
  // lo rechazaría, pero un enlace con credenciales no tiene ningún uso legítimo
  // aquí y sí sirve para engañar a quien lo lee.
  if (parsed.username || parsed.password) return null;

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const allowed = ALLOWED_HOSTS[kind].some(
    (base) => host === base || host.endsWith(`.${base}`),
  );
  if (!allowed) return null;

  parsed.protocol = "https:";
  return parsed.toString();
}

/**
 * El campo de WhatsApp admite dos formas: un teléfono, que es lo que escribe
 * casi todo el mundo, o un enlace de wa.me. Se distinguen por si el valor
 * contiene letras.
 *
 * El filtro anterior era `value.startsWith('http')`, una comprobación de
 * prefijo sobre texto y no de esquema, que dejaba pasar `http:javascript:...`
 * para usarlo tal cual en el `href`.
 */
export function whatsappHref(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const raw = value.trim();
  if (!raw || raw.length > MAX_LENGTH) return null;

  if (!/[a-z]/i.test(raw)) {
    const digits = raw.replace(/[^0-9]/g, "");
    // Un número nacional mexicano son 10 dígitos; con prefijo internacional
    // llega a 15, que es el máximo del estándar E.164.
    return digits.length >= 8 && digits.length <= 15 ? `https://wa.me/${digits}` : null;
  }

  return safeExternalUrl(raw, "whatsapp");
}

/**
 * Enlace listo para pintar en un `href`, o `null` para no pintar nada.
 */
export function socialHref(value: unknown, kind: ExternalUrlKind): string | null {
  return kind === "whatsapp" ? whatsappHref(value) : safeExternalUrl(value, kind);
}
