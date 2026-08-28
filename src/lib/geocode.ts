export type ReverseGeocodeResult = {
  localidad: string;
  estado: string;
  pais: string;
};

/** Nominatim: coordenadas → municipio / estado. Sirve en cliente y servidor. */
export async function reverseGeocode(
  lat: number,
  lon: number
): Promise<ReverseGeocodeResult | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=es`,
      { headers: { "User-Agent": "FyNe/1.0 (https://fyne.mx)" } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data.address || {};
    const localidad =
      addr.municipality ||
      addr.city ||
      addr.town ||
      addr.village ||
      addr.suburb ||
      addr.county ||
      "";
    const estado = addr.state || addr.region || "";
    if (!localidad && !estado) return null;
    return {
      localidad,
      estado,
      pais: addr.country || "México",
    };
  } catch {
    return null;
  }
}
