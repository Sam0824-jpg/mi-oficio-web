
"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Briefcase, Calendar, MapPin, Trash2, Loader2, Users, MoreVertical, Pencil } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { readPagedItems } from "@/lib/paged-list";
import { LoadMoreButton } from "@/components/LoadMoreButton";

interface Vacante {
  id: number;
  titulo: string;
  descripcion: string;
  sueldo: string | null;
  creadoEn: string;
  isActive: boolean;
  _count: {
    applications: number;
  };
}

import { JobCandidatesViewer } from "@/components/JobCandidatesViewer";

export function EmployerJobPosts({ oficioId }: { oficioId: number }) {
  const [vacantes, setVacantes] = useState<Vacante[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const deleteBusyRef = useRef(false);
  const [jobToDelete, setJobToDelete] = useState<number | null>(null);
  const [viewingCandidatesFor, setViewingCandidatesFor] = useState<{ id: number, title: string } | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchVacantes = async () => {
      try {
        const res = await fetch(`/api/vacantes?oficioId=${oficioId}&role=owner&limit=20`);
        if (res.status === 401) {
          window.location.href = loginWithCallback();
          return;
        }
        if (res.ok) {
          setError(false);
          const page = readPagedItems<Vacante>(await res.json());
          setVacantes(page.items);
          setNextCursor(page.nextCursor);
          setHasMore(page.hasMore);
        } else {
          setError(true);
          const data = await res.json().catch(() => ({}));
          toast.error(typeof data.error === "string" ? data.error : "No se pudieron cargar tus empleos.");
        }
      } catch (error) {
        console.error("Error fetching vacantes:", error);
        setError(true);
        toast.error("No se pudieron cargar tus empleos.");
      } finally {
        setLoading(false);
      }
    };

    fetchVacantes();
  }, [oficioId]);

  const loadMore = async () => {
    if (!hasMore || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/vacantes?oficioId=${oficioId}&role=owner&limit=20&cursor=${encodeURIComponent(nextCursor)}`);
      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudieron cargar más empleos.");
        return;
      }
      const page = readPagedItems<Vacante>(await res.json());
      setVacantes((prev) => {
        const seen = new Set(prev.map((v) => v.id));
        return [...prev, ...page.items.filter((v) => !seen.has(v.id))];
      });
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (error) {
      console.error("Error fetching more vacantes:", error);
      toast.error("No se pudieron cargar más empleos.");
    } finally {
      setLoadingMore(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (deletingId !== null || deleteBusyRef.current) return;
    deleteBusyRef.current = true;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/vacantes/${id}`, {
        method: "DELETE"
      });

      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (res.ok) {
        setVacantes(prev => prev.filter(v => v.id !== id));
        setJobToDelete(null);
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "Error al eliminar el empleo.");
      }
    } catch (error) {
      console.error("Error deleting vacante:", error);
      toast.error("Error de conexión.");
    } finally {
      deleteBusyRef.current = false;
      setDeletingId(null);
    }
  };

  if (loading) return <div className="text-center py-10"><Loader2 className="animate-spin mx-auto text-muted-foreground" /></div>;

  // View Candidates Mode
  if (viewingCandidatesFor) {
      return (
          <JobCandidatesViewer 
            vacanteId={viewingCandidatesFor.id} 
            jobTitle={viewingCandidatesFor.title} 
            onClose={() => setViewingCandidatesFor(null)} 
          />
      );
  }

  if (vacantes.length === 0) {
    return (
      <div className="text-center py-12 border-2 border-dashed rounded-xl bg-muted/30">
        <Briefcase className="h-10 w-10 mx-auto mb-3 text-muted-foreground opacity-50" />
        <p className="text-muted-foreground font-medium">
          {error ? "No se pudieron cargar tus empleos." : "No has publicado ningún empleo aún."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {vacantes.map((vacante) => (
        <Card key={vacante.id} className="overflow-hidden border group hover:shadow-md transition-all">
          <CardContent className="p-4">
            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-base">{vacante.titulo}</h4>
                    {!vacante.isActive && <Badge variant="secondary" className="text-xs">Inactivo</Badge>}
                    <p className="text-xs text-muted-foreground mt-1">Publicado el {new Date(vacante.creadoEn).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <Badge variant="outline" className="flex items-center gap-1">
                        <Users className="h-3 w-3" /> {vacante._count?.applications || 0}
                    </Badge>
                  </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t mt-1">
                <Button 
                    variant="default" 
                    size="sm"
                    className="text-xs"
                    onClick={() => setViewingCandidatesFor({ id: vacante.id, title: vacante.titulo })}
                >
                    Ver Postulaciones
                </Button>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => window.location.href = `/profile/editar-empleo/${vacante.id}`}>
                            <Pencil className="mr-2 h-4 w-4" /> Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                            className="text-red-600 focus:text-red-600"
                            onClick={() => setJobToDelete(vacante.id)}
                            disabled={deletingId === vacante.id}
                        >
                            {deletingId === vacante.id ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <Trash2 className="mr-2 h-4 w-4" />
                            )}
                            Eliminar
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      <LoadMoreButton hasMore={hasMore} loading={loadingMore} onClick={loadMore} />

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
