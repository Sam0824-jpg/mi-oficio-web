/**
 * Comprobaciones de los helpers de seguridad, sin base de datos ni servidor.
 *
 *   node --experimental-strip-types scripts/check-security-helpers.ts
 */

import { escapeHtml, raw, safeHref, safeHtml } from "../src/lib/html-escape.ts";
import { coarseCoords, mapsHrefFromCoords, publicCoords, publicLocation } from "../src/lib/oficio-visibility.ts";
import { ipFromHeaders } from "../src/lib/rate-limit.ts";
import { isCloudinaryHost } from "../src/lib/media.ts";
import { bearerMatches } from "../src/lib/cron.ts";
import { PASSWORD_MIN_LENGTH } from "../src/lib/password-policy.ts";
import { isOpenNow } from "../src/lib/schedule.ts";
import { requiresSession, isPublicProfilePath } from "../src/lib/protected-paths.ts";
import { hasValidSession } from "../src/lib/session-guard.ts";

let failures = 0;

function check(label: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${ok ? "" : `\n       esperado ${JSON.stringify(expected)}\n       obtenido ${JSON.stringify(actual)}`}`);
}

console.log("\n-- escapado en plantillas de correo --");
check(
  "un nombre con etiquetas llega como texto",
  safeHtml`<p>${'<a href="https://evil/login">Verifica</a>'}</p>`,
  '<p>&lt;a href=&quot;https://evil/login&quot;&gt;Verifica&lt;/a&gt;</p>',
);
check("las comillas simples se escapan", escapeHtml("it's"), "it&#39;s");
check("el ampersand se escapa una sola vez", escapeHtml("a & b"), "a &amp; b");
check("null e undefined no imprimen texto", escapeHtml(null) + escapeHtml(undefined), "");
check("raw() deja pasar el HTML propio", safeHtml`${raw("<br/>")}`, "<br/>");
check(
  "un raw() con html anidado no se escapa dos veces",
  safeHtml`${raw(safeHtml`<b>${"<x>"}</b>`)}`,
  "<b>&lt;x&gt;</b>",
);

console.log("\n-- href de los correos --");
check("javascript: cae al enlace por defecto", safeHref("javascript:alert(1)", "https://fyne.mx"), "https://fyne.mx");
check("data: cae al enlace por defecto", safeHref("data:text/html,<script>", "https://fyne.mx"), "https://fyne.mx");
check("https se conserva", safeHref("https://fyne.mx/agenda", "https://fyne.mx"), "https://fyne.mx/agenda");
// URL percent-codifica la comilla al normalizar, así que no queda ni el
// carácter con el que se cerraría el atributo href.
check(
  "no se puede salir del atributo href",
  safeHref('https://fyne.mx/"onmouseover="x', "https://fyne.mx"),
  "https://fyne.mx/%22onmouseover=%22x",
);

console.log("\n-- ubicación oculta --");
const oculto = {
  showLocation: false,
  latitud: 20.67,
  longitud: -103.35,
  direccionText: "Calle Falsa 123",
  googleMapsUrl: "https://maps.google.com/?q=20.67,-103.35",
};
check("no se publican coordenadas", publicCoords(oculto), { latitud: null, longitud: null });
check("googleMapsUrl tampoco se publica", publicLocation(oculto), {
  direccionText: "Ubicación oculta",
  googleMapsUrl: null,
  latitud: null,
  longitud: null,
});
check("con la ubicación visible no se toca nada", publicLocation({ ...oculto, showLocation: true }), {
  direccionText: "Calle Falsa 123",
  googleMapsUrl: "https://maps.google.com/?q=20.67,-103.35",
  latitud: 20.67,
  longitud: -103.35,
});
// Si una consulta olvidara traer el flag, debe ocultarse, no publicarse.
check(
  "sin el flag se oculta en lugar de publicar",
  publicCoords({ ...oculto, showLocation: undefined as unknown as boolean }),
  { latitud: null, longitud: null },
);
check(
  "las coordenadas se redondean a ~1 km",
  coarseCoords({ latitud: 20.674351, longitud: -103.351234 }),
  { latitud: 20.67, longitud: -103.35 },
);
check("sin coordenadas no se inventa un enlace de mapas", mapsHrefFromCoords({ latitud: null, longitud: null }), null);
check(
  "el enlace de mapas usa las coordenadas ya redondeadas",
  mapsHrefFromCoords({ latitud: 20.67, longitud: -103.35 }),
  "https://www.google.com/maps?q=20.67,-103.35",
);

console.log("\n-- IP de confianza --");
check(
  "Vercel gana a un X-Forwarded-For inventado",
  ipFromHeaders(new Headers({
    "x-forwarded-for": "1.1.1.1",
    "x-vercel-forwarded-for": "9.9.9.9",
  })),
  "9.9.9.9",
);
check(
  "sin cabecera de Vercel se usa x-real-ip",
  ipFromHeaders(new Headers({ "x-real-ip": "8.8.8.8", "x-forwarded-for": "1.1.1.1" })),
  "8.8.8.8",
);
check("sin ninguna cabecera no se inventa una IP", ipFromHeaders(new Headers()), "unknown-ip");

console.log("\n-- origen de archivos --");
check("un host ajeno no se pinta", isCloudinaryHost("https://evil.example/cv.pdf"), false);
check("javascript no pasa", isCloudinaryHost("javascript:alert(1)"), false);
check("Cloudinary https sí", isCloudinaryHost("https://res.cloudinary.com/demo/image/upload/x.pdf"), true);

console.log("\n-- cron --");
check("el Bearer correcto pasa", bearerMatches("Bearer s3cret", "s3cret"), true);
check("un Bearer distinto no pasa", bearerMatches("Bearer other", "s3cret"), false);
check("sin cabecera no pasa", bearerMatches(null, "s3cret"), false);
check("una longitud distinta no lanza", bearerMatches("Bearer x", "s3cret"), false);

console.log("\n-- contraseña --");
check("el mínimo es 12", PASSWORD_MIN_LENGTH, 12);

console.log("\n-- horario abierto --");
const abierto = JSON.stringify({
  sun: { active: false, open: "09:00", close: "18:00" },
  mon: { active: true, open: "09:00", close: "18:00" },
  tue: { active: true, open: "09:00", close: "18:00" },
  wed: { active: true, open: "09:00", close: "18:00" },
  thu: { active: true, open: "09:00", close: "18:00" },
  fri: { active: true, open: "09:00", close: "18:00" },
  sat: { active: false, open: "09:00", close: "18:00" },
});
const lunesMediodia = new Date("2026-09-07T18:00:00.000Z"); // 12:00 Ciudad de México (UTC-6)
check("un día activo a mediodía está abierto", isOpenNow(abierto, lunesMediodia), true);
const lunesCerrado = JSON.stringify({
  ...JSON.parse(abierto),
  mon: { active: false, open: "09:00", close: "18:00" },
});
check("el mismo horario con el día apagado está cerrado", isOpenNow(lunesCerrado, lunesMediodia), false);
check("sin JSON no está abierto", isOpenNow(null, lunesMediodia), false);

console.log("\n-- rutas con sesión --");
check("la ficha pública no pide login", isPublicProfilePath("/profile/42"), true);
check("el panel sí pide login", requiresSession("/profile"), true);
check("completar oficio pide login", requiresSession("/profile/complete"), true);
check("agenda pide login", requiresSession("/agenda"), true);
check("el inicio no pide login", requiresSession("/"), false);
check("el registro no pide login", requiresSession("/register"), false);

console.log("\n-- sesión válida --");
check("sin usuario no hay sesión", hasValidSession({ user: { id: "", email: "" } }), false);
check("con id sí hay sesión", hasValidSession({ user: { id: "1", email: "a@b.c" } }), true);
check("un error en el token no cuenta", hasValidSession({ error: "SessionRevoked", user: { id: "1" } }), false);

console.log(`\n${failures === 0 ? "Todo correcto" : `${failures} comprobaciones fallidas`}\n`);
process.exit(failures === 0 ? 0 : 1);
