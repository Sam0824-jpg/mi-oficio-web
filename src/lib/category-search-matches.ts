import { normalizeText } from "@/lib/utils";
import type { Category, CategoryGroup, OficioResult, SearchTab } from "@/components/CategorySearchResults";
import type { LocationScope } from "@/hooks/useUserLocation";

export function getCategorySearchMatches({
  matchingOficios,
  searchTerm,
  locationScope,
  locationEstado,
  locationLocalidad,
  selectedLocalidades,
  sort,
  isNear,
  userLocation,
  activeTab,
}: {
  matchingOficios: OficioResult[];
  searchTerm: string;
  locationScope: LocationScope;
  locationEstado: string | null;
  locationLocalidad: string | null;
  selectedLocalidades: string[];
  sort: string;
  isNear: boolean;
  userLocation: { lat: number; lng: number } | null;
  activeTab: SearchTab;
}) {
  const searchNorm = normalizeText(searchTerm);
  const searchKeywords = searchNorm.split(/\s+/).filter((w) => w.length > 0);

  const locationFilteredOficios = matchingOficios.filter((o) => {
    if (locationScope === "pais") return true;
    if (locationScope === "estado" && locationEstado) {
      const estNorm = normalizeText(locationEstado);
      const oEstNorm = normalizeText(o.estado || "");
      if (!oEstNorm) return false;
      return oEstNorm.includes(estNorm) || estNorm.includes(oEstNorm);
    }
    if (locationScope === "localidad") {
      const allLocs = [locationLocalidad, ...selectedLocalidades].filter(Boolean) as string[];
      if (allLocs.length === 0) return true;
      const oLocNorm = normalizeText(o.localidad || "");
      if (!oLocNorm) return false;
      return allLocs.some((loc) => {
        const locNorm = normalizeText(loc);
        return locNorm && (oLocNorm.includes(locNorm) || locNorm.includes(oLocNorm));
      });
    }
    return true;
  });

  let matchingBusinesses = locationFilteredOficios.filter((o) => {
    if (!searchTerm || searchTerm.length === 0) return false;
    const tituloNorm = normalizeText(o.titulo);
    return searchKeywords.some((kw) => tituloNorm.includes(kw));
  });

  if (sort === "rating") {
    matchingBusinesses = [...matchingBusinesses].sort((a, b) => b.avgRating - a.avgRating);
  } else if (sort === "price" || sort === "rating_price") {
    matchingBusinesses = [...matchingBusinesses].sort((a, b) => (a.minPrice || Infinity) - (b.minPrice || Infinity));
  } else if (isNear && userLocation) {
    matchingBusinesses = [...matchingBusinesses].sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
  }

  let matchingProducts = locationFilteredOficios.flatMap((o) =>
    (o.catalog || [])
      .filter((item) => {
        if (!searchTerm || searchTerm.length === 0) return false;
        const nameNorm = normalizeText(item.name);
        const descNorm = normalizeText(item.description || "");
        return searchKeywords.some((kw) => nameNorm.includes(kw) || descNorm.includes(kw));
      })
      .map((item) => ({ ...item, oficio: o }))
  );

  if (sort === "rating") {
    matchingProducts = [...matchingProducts].sort((a, b) => b.oficio.avgRating - a.oficio.avgRating);
  } else if (sort === "price" || sort === "rating_price") {
    // Precio 0 o nulo significa "sin precio", así que va al final en vez de
    // aparecer como lo más barato.
    matchingProducts = [...matchingProducts].sort(
      (a, b) => (a.price || Infinity) - (b.price || Infinity)
    );
  } else if (isNear && userLocation) {
    matchingProducts = [...matchingProducts].sort((a, b) => (a.oficio.distance ?? Infinity) - (b.oficio.distance ?? Infinity));
  }

  let businessesForMap: OficioResult[] = [];
  let showMapButton = false;

  if (activeTab === "products" && matchingProducts.length > 0) {
    businessesForMap = Array.from(new Map(matchingProducts.map((p) => [p.oficio.id, p.oficio])).values());
    showMapButton = true;
  } else if (activeTab === "businesses" && matchingBusinesses.length > 0) {
    businessesForMap = matchingBusinesses;
    showMapButton = true;
  }

  return { matchingBusinesses, matchingProducts, businessesForMap, showMapButton };
}

export function buildLocationAwareCounts(oficios: OficioResult[]): Record<string, number> {
  const counts: Record<string, number> = {};
  oficios.forEach((o) => {
    if (o.category?.slug) {
      counts[o.category.slug] = (counts[o.category.slug] || 0) + 1;
    }
  });
  return counts;
}

export function filterCategoryGroups(
  groupOrder: string[],
  groupedCategories: Record<string, Category[]>,
  searchTerm: string
): CategoryGroup[] {
  return groupOrder
    .map((groupName) => {
      const cats = groupedCategories[groupName] || [];
      const filteredCats = cats.filter((cat) => {
        if (!searchTerm || searchTerm.trim().length === 0) return true;
        return normalizeText(cat.nombre).includes(normalizeText(searchTerm));
      });

      return {
        groupName,
        cats: filteredCats,
        hasMatch: filteredCats.length > 0,
      };
    })
    .filter((group) => group.hasMatch && group.cats.length > 0);
}
