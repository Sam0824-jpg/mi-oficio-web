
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

export function EmployerJobPosts({ oficioId }: { oficioId: number }) {
  const [vacantes, setVacantes] = useState<Vacante[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);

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

  if (vacantes.length === 0) {
    return (
      <div className="text-center py-12 border-2 border-dashed rounded-xl bg-muted/30">
        <Briefcase className="h-10 w-10 mx-auto mb-3 text-muted-foreground opacity-50" />
        <p className="text-muted-foreground font-medium">No has publicado ningún empleo aún.</p>
        <p className="text-xs text-muted-foreground mt-1">Usa el botón "Publicar Empleo" para comenzar.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {vacantes.map((vacante) => (
        <Card key={vacante.id} className="overflow-hidden border group hover:shadow-md transition-all">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                    <h4 className="font-bold text-lg">{vacante.titulo}</h4>
                    {!vacante.isActive && <Badge variant="secondary">Inactivo</Badge>}
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                        <Users className="h-4 w-4" /> {vacante._count?.applications || 0} Postulaciones
                    </span>
                    {vacante.sueldo && (
                        <span className="text-green-600 font-medium">
                            {vacante.sueldo}
                        </span>
                    )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* 
                  Future enhancement: "Ver Postulaciones" button here specifically for this job? 
                  For now the main "EmployerApplications" view shows all applications, which is fine, 
                  but maybe filtering in future would be better.
                  The user only asked for Delete option.
                */}
                <Button 
                    variant="outline" 
                    size="sm"
                    className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
                    onClick={() => handleDelete(vacante.id)}
                    disabled={deletingId === vacante.id}
                >
                    {deletingId === vacante.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
                    Eliminar Empleo
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
