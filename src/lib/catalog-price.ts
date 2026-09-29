/**
 * Precios de la sección Precios/Menú.
 *
 * En la base de datos `CatalogItem.price` vale 0 cuando el dueño no puso
 * precio: las filas que existían antes de esta sección se crearon así. Por eso
 * 0 significa "sin precio" y no "gratis", y el filtro de precio y las tarjetas
 * tienen que ignorarlo en lugar de tratarlo como el más barato.
 */

/** Tope defensivo para que un precio pegado a mano no desborde la columna. */
const MAX_PRICE = 9_999_999;

/** Convierte lo que escribe el dueño ("$1,500.50") a un número guardable. */
export function normalizeCatalogPrice(raw: unknown): number {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    return Math.min(Math.round(raw * 100) / 100, MAX_PRICE);
  }
  if (typeof raw !== "string") return 0;

  const cleaned = raw.replace(/[^0-9.]/g, "");
  if (!cleaned) return 0;
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.min(Math.round(parsed * 100) / 100, MAX_PRICE);
}

export function hasCatalogPrice(price: number | null | undefined): boolean {
  return typeof price === "number" && Number.isFinite(price) && price > 0;
}

/** Precio con el que un negocio entra al filtro: el más bajo ya publicado. */
export function lowestCatalogPrice(
  items: { price?: number | null }[] | null | undefined
): number {
  if (!items || items.length === 0) return Infinity;
  let min = Infinity;
  for (const item of items) {
    if (hasCatalogPrice(item.price) && (item.price as number) < min) {
      min = item.price as number;
    }
  }
  return min;
}

export function formatCatalogPrice(price: number): string {
  return `$${price.toLocaleString("es-MX", {
    minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
