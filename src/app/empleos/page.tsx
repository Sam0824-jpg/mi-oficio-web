"use client";

import { Button } from "@/components/ui/button";
import { Search, Plus } from "lucide-react";
import Link from "next/link";
import { EmpleoCard } from "@/components/empleos/EmpleoCard";
import { MisEmpleosDialog } from "@/components/empleos/MisEmpleosDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useEmpleosBoard } from "@/hooks/useEmpleosBoard";

export default function EmpleosPage() {
  const {
    session,
    searchTerm,
    setSearchTerm,
    loading,
    deletingId,
    jobToDelete,
    setJobToDelete,
    canPostJobs,
    filteredEmpleos,
    myUserId,
    myJobs,
    handleDelete,
    handleToggleSave,
  } = useEmpleosBoard();

  return (
    <div className="container mx-auto py-16 px-4 md:px-6 min-h-screen">
      <div className="text-center mb-12">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Bolsa de Trabajo</h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Explora las últimas ofertas de empleo y encuentra tu próxima oportunidad laboral.
        </p>
      </div>

      <div className="relative max-w-2xl mx-auto mb-12">
        <div className="flex flex-row items-center gap-2 md:gap-4 w-full">
          <div className="relative flex-1 h-10">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar por puesto o empresa..."
              className="w-full h-full pl-10 pr-4 rounded-full border border-border/40 bg-secondary/30 text-foreground placeholder:text-muted-foreground/70 shadow-sm focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50 transition-all text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button
            className="h-10 px-6 rounded-full bg-foreground text-background text-sm font-medium hover:opacity-90 transition-opacity shadow-md min-w-[80px] md:min-w-[100px]"
            onClick={() => {}}
          >
            Buscar
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto mb-8 w-full flex items-center justify-between gap-4">
          {canPostJobs && (
            <MisEmpleosDialog
              jobs={myJobs}
              deletingId={deletingId}
              onRequestDelete={setJobToDelete}
            />
          )}

          {!session?.user && <div />}

          {canPostJobs && (
          <Button className="rounded-full shadow-md h-9 text-xs px-5" asChild>
              <Link href="/profile/publicar-empleo">
                  <Plus className="h-3.5 w-3.5 mr-2" /> Publicar Empleo
              </Link>
          </Button>
          )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEmpleos.map((empleo) => (
              <EmpleoCard
                key={empleo.id}
                empleo={empleo}
                myUserId={myUserId}
                deletingId={deletingId}
                onToggleSave={handleToggleSave}
                onRequestDelete={setJobToDelete}
              />
            ))}
        </div>
      )}

      {!loading && filteredEmpleos.length === 0 && (
        <div className="text-center py-12 text-muted-foreground bg-secondary/10 rounded-3xl border border-border/40 border-dashed">
          <p className="text-lg">No se encontraron empleos</p>
          {searchTerm && (
            <Button variant="link" onClick={() => setSearchTerm("")} className="mt-2">
                Limpiar búsqueda
            </Button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={jobToDelete !== null}
        onOpenChange={(open) => { if (!open) setJobToDelete(null); }}
        title="¿Eliminar este empleo?"
        description="Se eliminarán también todas las postulaciones asociadas. Esta acción no se puede deshacer."
        confirmLabel="Sí, eliminar empleo"
        loading={deletingId !== null}
        onConfirm={() => { if (jobToDelete !== null) void handleDelete(jobToDelete); }}
      />
    </div>
  );
}
