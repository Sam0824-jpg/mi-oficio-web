"use client";

import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import type { OficioResult } from "@/components/CategorySearchResults";

export type CategoryProduct = {
  name: string;
  description?: string;
  price: number;
  oficio: OficioResult;
};

export function CategoryProductCard({ product }: { product: CategoryProduct }) {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push(`/profile/${product.oficio.ownerId}?oficioId=${product.oficio.id}`)}
      className="group cursor-pointer"
    >
      <Card className="border-border/40 bg-card rounded-2xl overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 h-full">
        <div className="p-4">
          <div className="flex justify-between items-start gap-2 mb-1">
            <h3 className="text-sm font-semibold tracking-tight group-hover:text-primary transition-colors truncate flex-1">
              {product.name}
            </h3>
            {product.price > 0 && (
              <span className="text-sm font-bold text-primary shrink-0">${product.price.toLocaleString()}</span>
            )}
          </div>
          {product.description && (
            <p className="text-[11px] text-muted-foreground line-clamp-2 mb-2">{product.description}</p>
          )}
          <div className="flex items-center gap-1.5 mt-2">
            <span className="text-[10px] text-muted-foreground">por</span>
            <span className="text-[10px] font-medium truncate">{product.oficio.titulo}</span>
            {product.oficio.verified && <VerifiedBadge className="h-3 w-3 shrink-0" />}
            <span
              className={`ml-auto text-[10px] font-medium ${
                product.oficio.isOpen ? "text-green-600" : "text-red-500"
              }`}
            >
              {product.oficio.isOpen ? "● Abierto" : "● Cerrado"}
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
