/**
 * Aplicación del interruptor "Mostrar Ubicación" de un oficio.
 *
 * El flag se respetaba en el perfil público para `direccionText`, `latitud` y
 * `longitud`, pero no para `googleMapsUrl`, que apunta al mismo sitio, y no se
 * consultaba en absoluto en la búsqueda. Un profesional que trabaja desde casa
 * lo desactivaba creyendo que ocultaba su domicilio y seguía siendo accesible
 * sin autenticarse. Centralizarlo aquí es lo que evita que el próximo endpoint
 * que devuelva un oficio se vuelva a olvidar de un campo.
 */

export const HIDDEN_LOCATION_TEXT = "Ubicación oculta";

type Coords = { latitud: number | null; longitud: number | null };

// `showLocation` es obligatorio en el tipo para que olvidarlo en un `select`
// sea un error de compilación donde el tipo se conoce.
type LocationSource = Partial<Coords> & {
  showLocation: boolean;
  direccionText?: string | null;
  googleMapsUrl?: string | null;
};

/**
 * `true` cuando el profesional ha pedido no publicar su ubicación.
 *
 * Se exige `true` explícito en lugar de descartar `false`: si algún día una
 * consulta deja de traer el campo, el resultado es que la ubicación deja de
 * aparecer, no que se publique la de quien pidió ocultarla.
 */
export function isLocationHidden(oficio: { showLocation: boolean }): boolean {
  return oficio.showLocation !== true;
}

/**
 * Coordenadas publicables. Para quien oculta la ubicación se devuelven nulas,
 * de modo que no aparezca en el mapa.
 */
export function publicCoords(oficio: LocationSource): Coords {
  if (isLocationHidden(oficio)) return { latitud: null, longitud: null };
  return { latitud: oficio.latitud ?? null, longitud: oficio.longitud ?? null };
}

/**
 * Conjunto completo de campos de ubicación para un perfil público.
 */
export function publicLocation(oficio: LocationSource): Coords & {
  direccionText: string | null;
  googleMapsUrl: string | null;
} {
  if (isLocationHidden(oficio)) {
    return {
      direccionText: HIDDEN_LOCATION_TEXT,
      googleMapsUrl: null,
      latitud: null,
      longitud: null,
    };
  }
  return {
    direccionText: oficio.direccionText ?? null,
    googleMapsUrl: oficio.googleMapsUrl ?? null,
    ...publicCoords(oficio),
  };
}

/**
 * Redondea coordenadas a ~1 km. Un visitante sin sesión no necesita la
 * puerta exacta para ver el mapa del barrio; un volcado de `/api/users/[id]`
 * sí se beneficia de los decimales extra.
 */
export function coarseCoords(coords: Coords): Coords {
  const round = (value: number | null) =>
    value == null || !Number.isFinite(value) ? null : Math.round(value * 100) / 100;
  return { latitud: round(coords.latitud), longitud: round(coords.longitud) };
}

/**
 * Enlace de mapas construido a partir de las coordenadas ya publicables.
 * Evita devolver el `googleMapsUrl` guardado (que puede llevar la calle
 * exacta) a quien no tiene sesión.
 */
export function mapsHrefFromCoords(coords: Coords): string | null {
  if (coords.latitud == null || coords.longitud == null) return null;
  return `https://www.google.com/maps?q=${coords.latitud},${coords.longitud}`;
}
