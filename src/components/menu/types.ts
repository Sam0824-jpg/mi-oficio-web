/**
 * Sección Precios / Menú de un perfil.
 *
 * En el formulario el precio viaja como texto porque es lo que escribe el
 * dueño; el servidor lo normaliza al guardar. En lectura ya es un número, y
 * 0 significa "sin precio" (ver src/lib/catalog-price.ts).
 */

export interface MenuItem {
  id: number;
  name: string;
  price: string;
  description: string;
  imageUrl: string | null;
}

export interface PublicMenuItem {
  id: number;
  name: string;
  price?: number | null;
  description?: string | null;
  imageUrl?: string | null;
}

/** Convierte lo que devuelve la API en filas editables del formulario. */
export function toMenuItems(raw: PublicMenuItem[] | null | undefined): MenuItem[] {
  if (!raw) return [];
  return raw.map((item) => ({
    id: item.id,
    name: item.name ?? "",
    price: item.price && item.price > 0 ? String(item.price) : "",
    description: item.description ?? "",
    imageUrl: item.imageUrl ?? null,
  }));
}
