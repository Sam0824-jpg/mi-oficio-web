"use client";

import { Map as MapIcon, List as ListIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SearchTab } from "@/components/CategorySearchResults";

export function CategorySearchTabs({
  activeTab,
  setActiveTab,
  setShowMap,
  showMap,
  showMapButton,
  productCount,
  businessCount,
  categoryCount,
}: {
  activeTab: SearchTab;
  setActiveTab: (tab: SearchTab) => void;
  setShowMap: (show: boolean) => void;
  showMap: boolean;
  showMapButton: boolean;
  productCount: number;
  businessCount: number;
  categoryCount: number;
}) {
  const selectTab = (tab: SearchTab) => {
    setActiveTab(tab);
    setShowMap(false);
  };

  return (
    <>
      <div className="flex items-center gap-1 bg-muted/50 border border-border/30 rounded-full p-1 w-full">
        <button
          type="button"
          onClick={() => selectTab("products")}
          className={cn(
            "flex-1 px-2 py-1.5 rounded-full text-xs font-medium transition-all duration-200 text-center",
            activeTab === "products"
              ? "bg-background text-foreground shadow-sm border border-border/40"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Productos
          <span className="ml-1 text-[10px] text-muted-foreground">{productCount}</span>
        </button>
        <button
          type="button"
          onClick={() => selectTab("businesses")}
          className={cn(
            "flex-1 px-2 py-1.5 rounded-full text-xs font-medium transition-all duration-200 text-center",
            activeTab === "businesses"
              ? "bg-background text-foreground shadow-sm border border-border/40"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Negocios
          <span className="ml-1 text-[10px] text-muted-foreground">{businessCount}</span>
        </button>
        <button
          type="button"
          onClick={() => selectTab("categories")}
          className={cn(
            "flex-1 px-2 py-1.5 rounded-full text-xs font-medium transition-all duration-200 text-center",
            activeTab === "categories"
              ? "bg-background text-foreground shadow-sm border border-border/40"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Categorías
          <span className="ml-1 text-[10px] text-muted-foreground">{categoryCount}</span>
        </button>
      </div>

      {showMapButton && (
        <button
          type="button"
          onClick={() => setShowMap(!showMap)}
          className={cn(
            "w-full py-1.5 rounded-full text-xs font-medium transition-all border flex items-center justify-center gap-1.5",
            showMap
              ? "bg-secondary text-secondary-foreground border-secondary shadow-sm"
              : "bg-foreground text-background hover:opacity-90 border-transparent shadow-sm"
          )}
        >
          {showMap ? <ListIcon className="h-3.5 w-3.5" /> : <MapIcon className="h-3.5 w-3.5" />}
          {showMap ? "Ver Lista" : "Ver Mapa"}
        </button>
      )}
    </>
  );
}
