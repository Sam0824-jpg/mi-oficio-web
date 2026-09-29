"use client";

import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import Link from "next/link";
import { EmpleoCard } from "@/components/empleos/EmpleoCard";
import { EmpleosEmpty, EmpleosError, EmpleosHeader, EmpleosLoading, EmpleosSearchBar } from "@/components/empleos/EmpleosChrome";
import { MisEmpleosDialog } from "@/components/empleos/MisEmpleosDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useEmpleosBoard } from "@/hooks/useEmpleosBoard";
import { LoadMoreButton } from "@/components/LoadMoreButton";

export default function EmpleosPage() {
  const {
    session,
    searchTerm,
    setSearchTerm,
    loading,
    error,
    loadingMore,
    hasMore,
    loadMore,
    deletingId,
    jobToDelete,
    setJobToDelete,
    canPostJobs,
    filteredEmpleos,
    myUserId,
    myJobs,
    myJobsError,
    handleDelete,
    handleToggleSave,
    handleApplied,
  } = useEmpleosBoard();

  return (
    <div className="container mx-auto py-16 px-4 md:px-6 min-h-screen">
      <EmpleosHeader />

      <EmpleosSearchBar searchTerm={searchTerm} onSearchChange={setSearchTerm} />

      <div className="max-w-2xl mx-auto mb-8 w-full flex items-center justify-between gap-4">
          {canPostJobs && (
            <MisEmpleosDialog
              jobs={myJobs}
              jobsError={myJobsError}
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
        <EmpleosLoading />
      ) : error ? (
        <EmpleosError message={error} onRetry={() => window.location.reload()} />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEmpleos.map((empleo) => (
                <EmpleoCard
                  key={empleo.id}
                  empleo={empleo}
                  myUserId={myUserId}
                  deletingId={deletingId}
                  onToggleSave={handleToggleSave}
                  onRequestDelete={setJobToDelete}
                  onApplied={handleApplied}
                />
              ))}
          </div>
          {!searchTerm && (
            <LoadMoreButton hasMore={hasMore} loading={loadingMore} onClick={loadMore} />
          )}
        </>
      )}

      {!loading && !error && filteredEmpleos.length === 0 && (
        <EmpleosEmpty searchTerm={searchTerm} onClear={() => setSearchTerm("")} />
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
