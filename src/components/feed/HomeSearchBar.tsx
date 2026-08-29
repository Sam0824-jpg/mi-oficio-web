"use client";

import { useRouter } from "next/navigation";
import { Search, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function HomeSearchBar({
  showPublish,
  onPublish,
}: {
  showPublish: boolean;
  onPublish: (e: React.MouseEvent) => void;
}) {
  const router = useRouter();

  return (
    <div className="mb-2 flex items-center justify-between gap-3 md:gap-4 animate-in fade-in duration-500">
      <div className="flex-1 min-w-0">
        <div
          style={{ viewTransitionName: "search-bar" }}
          className="relative overflow-hidden flex items-center w-full h-12 md:h-14 bg-secondary/30 hover:bg-secondary/50 border border-border/80 shadow-sm rounded-full transition-all duration-300 focus-within:border-primary/50 group cursor-text"
        >
          <Search className="absolute left-4 md:left-5 h-5 w-5 md:h-6 md:w-6 text-muted-foreground group-focus-within:text-primary transition-colors shrink-0" />
          <div className="absolute inset-0 flex items-center pl-11 md:pl-14 pr-4 pointer-events-none">
            <span className="text-[16px] md:text-base text-muted-foreground/90 font-medium truncate">
              ¿Qué estás buscando?
            </span>
          </div>
          <button
            type="button"
            aria-label="Buscar"
            className="absolute inset-0 w-full h-full bg-transparent border-none outline-none cursor-text"
            onClick={() => router.push("/categorias")}
            onTouchEnd={(e) => {
              e.preventDefault();
              router.push("/categorias");
            }}
          />
        </div>
      </div>

      {showPublish && (
        <Button
          variant="outline"
          className="rounded-xl border border-border/80 bg-transparent shadow-sm h-12 md:h-14 w-9 p-0 shrink-0 hover:bg-secondary/50 transition-all"
          onClick={onPublish}
        >
          <Plus className="h-5 w-5" />
          <span className="sr-only">Publicar</span>
        </Button>
      )}
    </div>
  );
}
