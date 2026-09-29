"use client";

import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";

export function EmpleosHeader() {
  return (
    <div className="text-center mb-12">
      <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Bolsa de Trabajo</h1>
      <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
        Explora las últimas ofertas de empleo y encuentra tu próxima oportunidad laboral.
      </p>
    </div>
  );
}

export function EmpleosSearchBar({
  searchTerm,
  onSearchChange,
}: {
  searchTerm: string;
  onSearchChange: (value: string) => void;
}) {
  return (
    <form
      className="relative max-w-2xl mx-auto mb-12"
      onSubmit={(e) => {
        e.preventDefault();
      }}
    >
      <div className="flex flex-row items-center gap-2 md:gap-4 w-full">
        <div className="relative flex-1 h-10">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            placeholder="Buscar por puesto o empresa..."
            className="w-full h-full pl-10 pr-4 rounded-full border border-border/40 bg-secondary/30 text-foreground placeholder:text-muted-foreground/70 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50 transition-all text-sm"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        <button
          type="submit"
          className="h-10 px-6 rounded-full bg-foreground text-background text-sm font-medium hover:opacity-90 transition-opacity shadow-md min-w-[80px] md:min-w-[100px]"
        >
          Buscar
        </button>
      </div>
    </form>
  );
}

export function EmpleosLoading() {
  return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
    </div>
  );
}

export function EmpleosEmpty({
  searchTerm,
  onClear,
}: {
  searchTerm: string;
  onClear: () => void;
}) {
  return (
    <div className="text-center py-12 text-muted-foreground bg-secondary/10 rounded-3xl border border-border/40 border-dashed">
      <p className="text-lg">No se encontraron empleos</p>
      {searchTerm && (
        <Button variant="link" onClick={onClear} className="mt-2">
          Limpiar búsqueda
        </Button>
      )}
    </div>
  );
}

export function EmpleosError({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="text-center py-12 text-muted-foreground bg-secondary/10 rounded-3xl border border-border/40 border-dashed space-y-3">
      <p className="text-lg">{message || "No se pudieron cargar los empleos"}</p>
      {onRetry && (
        <Button variant="link" onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </div>
  );
}
