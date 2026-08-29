"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus } from "lucide-react";
import { normalizeText } from "@/lib/utils";
import type { ProfileCategory } from "./category-types";

export function CategoryPicker({
  categories,
  selectedSlugs,
  onToggle,
  onRequestCustom,
  maxCategories,
}: {
  categories: ProfileCategory[];
  selectedSlugs: string[];
  onToggle: (slug: string) => void;
  onRequestCustom: () => void;
  maxCategories: number;
}) {
  const [searchQuery, setSearchQuery] = useState("");

  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    categories.forEach((c) => {
      if (c.group) counts[c.group] = (counts[c.group] || 0) + 1;
    });
    return counts;
  }, [categories]);

  const filteredCategories = categories.filter((cat) =>
    normalizeText(cat.name).includes(normalizeText(searchQuery))
  );

  const filteredGroups = Array.from(
    new Set(filteredCategories.map((c) => c.group).filter(Boolean))
  ) as string[];
  filteredGroups.sort((a, b) => (groupCounts[b] || 0) - (groupCounts[a] || 0));

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">
        Categorías ({maxCategories >= 999 ? "Ilimitadas" : `Máx ${maxCategories}`})
      </label>

      <Input
        placeholder="Buscar categoría..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="mb-2"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-60 overflow-y-auto p-2 border rounded-lg">
        {filteredGroups.map((group) => (
          <div key={group}>
            <h5 className="font-bold text-xs text-muted-foreground mb-1 uppercase">{group}</h5>
            <div className="space-y-1">
              {filteredCategories
                .filter((c) => c.group === group)
                .map((cat) => (
                  <div key={cat.id} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={selectedSlugs.includes(cat.slug)}
                      onChange={() => onToggle(cat.slug)}
                      className="rounded border-gray-300 text-primary focus:ring-primary"
                    />
                    <span className="text-sm">{cat.name}</span>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>

      <Button
        type="button"
        onClick={onRequestCustom}
        variant="link"
        size="sm"
        className="flex items-center gap-1 text-primary hover:underline mt-2"
      >
        <Plus className="h-4 w-4" /> ¿No encuentras tu servicio? Agrégalo
      </Button>
    </div>
  );
}
