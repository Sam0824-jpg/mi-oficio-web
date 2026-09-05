/**
 * Escapado de HTML para las plantillas de correo.
 *
 * Las plantillas interpolaban nombres, títulos y mensajes de usuario
 * directamente en el HTML, así que un mensaje de chat con
 * `<a href="https://evil/login">Verifica aquí</a>` llegaba a la víctima
 * renderizado dentro de un correo legítimo firmado por nuestro dominio. Los
 * clientes de correo no ejecutan scripts, pero sí pintan enlaces y estilos, que
 * es todo lo que hace falta para un phishing convincente.
 *
 * En lugar de exportar solo una función de escape, que hay que acordarse de
 * llamar, se exporta una plantilla etiquetada `safeHtml` que escapa por defecto
 * todo lo que se interpola. Para insertar HTML propio hay que envolverlo
 * explícitamente en `raw()`, de modo que en una revisión salte a la vista.
 */

const RAW = Symbol("trusted-html");

type RawHtml = { readonly [RAW]: string };

/** Marca un fragmento como HTML de confianza (nuestro, no del usuario). */
export function raw(value: string): RawHtml {
  return { [RAW]: value };
}

function isRaw(value: unknown): value is RawHtml {
  return typeof value === "object" && value !== null && RAW in value;
}

export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Plantilla etiquetada que escapa cada valor interpolado.
 *
 *   safeHtml`<p>Hola ${name}</p>${raw(bloqueOpcional)}`
 */
export function safeHtml(strings: TemplateStringsArray, ...values: unknown[]): string {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    out += isRaw(value) ? value[RAW] : escapeHtml(value);
    out += strings[i + 1];
  }
  return out;
}

/**
 * URL para usar en un atributo `href`. Solo se permiten http y https: así una
 * URL construida a partir de datos de usuario no puede convertirse en
 * `javascript:` ni en un `data:` con HTML dentro.
 */
export function safeHref(value: unknown, fallback: string): string {
  if (typeof value !== "string") return escapeHtml(fallback);
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return escapeHtml(fallback);
    }
    return escapeHtml(parsed.toString());
  } catch {
    return escapeHtml(fallback);
  }
}
