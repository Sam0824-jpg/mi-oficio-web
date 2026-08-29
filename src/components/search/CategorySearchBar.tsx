"use client";

import { Search, Send } from "lucide-react";

export function CategorySearchBar({
  searchTerm,
  onSearchTermChange,
  onNotify,
}: {
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
  onNotify: () => void;
}) {
  return (
    <div className="mb-8 max-w-3xl mx-auto w-full animate-in fade-in slide-in-from-top-4 duration-500">
      <div
        style={{ viewTransitionName: "search-bar" }}
        className="relative flex items-center w-full h-14 md:h-16 bg-background hover:bg-background/95 backdrop-blur-lg border border-border/80 shadow-lg rounded-full transition-all duration-300 focus-within:shadow-xl focus-within:border-primary/50 group"
      >
        <Search className="absolute left-5 md:left-6 h-5 w-5 md:h-6 md:w-6 text-muted-foreground group-focus-within:text-primary transition-colors" />
        <input
          type="text"
          placeholder="¿Qué estás buscando? (Ej. plomero, limpieza, mecánico...)"
          className="w-full h-full pl-12 md:pl-16 pr-4 sm:pr-24 bg-transparent text-[16px] md:text-base text-foreground font-medium rounded-full focus:outline-none placeholder:text-muted-foreground/70"
          value={searchTerm}
          onChange={(e) => onSearchTermChange(e.target.value)}
          autoFocus
        />
        <div className="absolute right-2 hidden sm:flex items-center justify-center bg-primary text-primary-foreground rounded-full px-5 py-1.5 text-sm font-bold shadow-sm pointer-events-none">
          Buscar
        </div>
      </div>

      <div className="mt-3 w-full">
        <button
          type="button"
          onClick={onNotify}
          className="w-full flex items-center justify-center gap-2 text-sm font-semibold bg-foreground text-background hover:bg-foreground/90 px-4 py-3 rounded-full transition-all shadow-md"
        >
          <Send className="h-4 w-4" /> Notificar
        </button>
      </div>
    </div>
  );
}
