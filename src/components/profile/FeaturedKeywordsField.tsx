"use client";

import { Label } from "@/components/ui/label";
import { ServiceKeywordsEditor, CatalogItem } from "@/components/ServiceKeywordsEditor";

export function FeaturedKeywordsField({
  catalog,
  maxItems,
  onChange,
}: {
  catalog: CatalogItem[];
  maxItems: number;
  onChange: (items: CatalogItem[]) => void;
}) {
  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">
        Servicios / Productos Destacados (Máx {maxItems})
      </Label>
      <p className="text-xs text-muted-foreground mb-2">
        Agrega palabras clave de tus servicios principales.
      </p>
      <ServiceKeywordsEditor
        initialKeywords={catalog}
        onUpdate={onChange}
        mode="controlled"
        maxItems={maxItems}
      />
    </div>
  );
}
