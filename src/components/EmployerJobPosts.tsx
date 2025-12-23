
"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Briefcase, Calendar, MapPin, Trash2, Loader2, Users } from "lucide-react";

interface Vacante {
  id: number;
  titulo: string;
  descripcion: string;
  sueldo: string | null;
  createdAt: string;
  isActive: boolean;
  _count: {
    applications: number;
  };
}

import { JobCandidatesViewer } from "@/components/JobCandidatesViewer";

export function EmployerJobPosts({ oficioId }: { oficioId: number }) {
  const [vacantes, setVacantes] = useState<Vacante[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [viewingCandidatesFor, setViewingCandidatesFor] = useState<{ id: number, title: string } | null>(null);

  useEffect(() => {
    const fetchVacantes = async () => {
      try {
        const res = await fetch(`/api/vacantes?oficioId=${oficioId}&role=owner`);
        if (res.ok) {
          const data = await res.json();
          setVacantes(data);
        }
      } catch (error) {
        console.error("Error fetching vacantes:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchVacantes();
  }, [oficioId]);

  const handleDelete = async (id: number) => {
    if (!confirm("¿Estás seguro de eliminar este empleo? Se eliminarán también todas las postulaciones asociadas. Esta acción no se puede deshacer.")) return;
    
    setDeletingId(id);
    try {
      const res = await fetch(`/api/vacantes/${id}`, {
        method: "DELETE"
      });

      if (res.ok) {
        setVacantes(prev => prev.filter(v => v.id !== id));
      } else {
        alert("Error al eliminar el empleo.");
      }
    } catch (error) {
      console.error("Error deleting vacante:", error);
      alert("Error de conexión.");
    } finally {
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
        <p className="text-muted-foreground font-medium">No has publicado ningún empleo aún.</p>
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
                    <p className="text-xs text-muted-foreground mt-1">Publicado el {new Date(vacante.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <Badge variant="outline" className="flex items-center gap-1">
                        <Users className="h-3 w-3" /> {vacante._count?.applications || 0}
                    </Badge>
                  </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t mt-1">
                <Button 
                    variant="default" 
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => setViewingCandidatesFor({ id: vacante.id, title: vacante.titulo })}
                >
                    Ver Postulaciones
                </Button>
                <Button 
                    variant="ghost" 
                    size="sm"
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 h-9 w-9 p-0"
                    onClick={() => handleDelete(vacante.id)}
                    disabled={deletingId === vacante.id}
                    title="Eliminar Empleo"
                >
                    {deletingId === vacante.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
