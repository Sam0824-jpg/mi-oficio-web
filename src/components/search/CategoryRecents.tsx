"use client";

import Link from "next/link";
import type { Category } from "@/components/CategorySearchResults";

export function CategoryRecents({
  categories,
  onSelect,
}: {
  categories: Category[];
  onSelect: (cat: Category) => void;
}) {
  if (categories.length === 0) return null;

  return (
    <div className="mb-12">
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <span className="text-blue-500">↺</span> Recientes
          </h3>
        </div>
        <div className="flex overflow-x-auto scrollbar-hide gap-2 pb-2 w-full">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/oficios/${cat.slug}`}
              onClick={() => onSelect(cat)}
              className="px-4 py-2 rounded-full bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors text-sm border border-border/50 whitespace-nowrap shrink-0"
            >
              {cat.nombre}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
