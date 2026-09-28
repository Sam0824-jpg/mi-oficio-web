"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Briefcase, Calendar, Users, ArrowLeft, MoreVertical, Pencil, Trash2, Loader2 } from "lucide-react";
import { EmployerApplications } from "@/components/EmployerApplications";
import type { Vacante } from "./types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function MisEmpleosDialog({
  jobs,
  jobsError,
  deletingId,
  onRequestDelete,
}: {
  jobs: Vacante[];
  jobsError?: boolean;
  deletingId: number | null;
  onRequestDelete: (id: number) => void;
}) {
  const [selectedVacanteId, setSelectedVacanteId] = useState<number | null>(null);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="rounded-full shadow-sm h-9 text-xs gap-2 px-4 border-primary/20 hover:border-primary/50 hover:bg-primary/5">
            <Briefcase className="h-3.5 w-3.5" />
            Mis Empleos
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[80vh] flex flex-col">
        {selectedVacanteId ? (
           <div className="flex flex-col h-full overflow-hidden">
              <div className="flex items-center gap-2 mb-4 shrink-0">
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full" onClick={() => setSelectedVacanteId(null)}>
                      <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <DialogTitle className="text-base">Postulaciones</DialogTitle>
              </div>
              <div className="flex-1 overflow-y-auto pr-1">
                  <EmployerApplications vacanteId={selectedVacanteId} />
              </div>
           </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Mis Empleos Publicados</DialogTitle>
              <DialogDescription>
                Lista de tus vacantes activas y número de postulaciones.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4 overflow-y-auto pr-2">
              {jobsError ? (
                <div className="text-center py-8 text-muted-foreground bg-muted/30 rounded-lg border border-dashed space-y-3">
                  <p>No se pudieron cargar tus empleos.</p>
                  <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
                    Reintentar
                  </Button>
                </div>
              ) : jobs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground bg-muted/30 rounded-lg border border-dashed">
                  <p>No tienes empleos activos publicados.</p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {jobs.map((job) => (
                    <div
                        key={job.id}
                        className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/5 transition-colors cursor-pointer group"
                        onClick={() => setSelectedVacanteId(job.id)}
                    >
                      <div className="flex-1 min-w-0 pr-4">
                        <h4 className="font-medium truncate text-sm group-hover:text-primary transition-colors">{job.titulo}</h4>
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                          <Calendar className="h-3 w-3" />
                          Publicado: {new Date(job.creadoEn).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex flex-col items-end">
                            <span className="text-xs font-semibold bg-primary/10 text-primary px-2 py-1 rounded-full flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {job._count?.applications || 0}
                            </span>
                        </div>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2">
                                    <MoreVertical className="h-4 w-4 text-muted-foreground" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={(e) => {
                                    e.stopPropagation();
                                    window.location.href = `/profile/editar-empleo/${job.id}`;
                                }}>
                                    <Pencil className="mr-2 h-4 w-4" /> Editar
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    className="text-red-600 focus:text-red-600"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onRequestDelete(job.id);
                                    }}
                                    disabled={deletingId === job.id}
                                >
                                    {deletingId === job.id ? (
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
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
