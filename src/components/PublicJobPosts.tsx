"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Briefcase, MapPin, Calendar, DollarSign, Bookmark } from "lucide-react";

interface Vacante {
  id: number;
  titulo: string;
  descripcion: string;
  sueldo: string | null;
  creadoEn: string;
  isActive: boolean;
}

export function PublicJobPosts({ oficioId }: { oficioId: number }) {
  const [vacantes, setVacantes] = useState<Vacante[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVacantes = async () => {
      try {
        const res = await fetch(`/api/vacantes?oficioId=${oficioId}`);
        if (res.ok) {
          const data = await res.json();
          // Filter only active vacantes for public view
          setVacantes(data.filter((v: Vacante) => v.isActive));
        }
      } catch (error) {
        console.error("Error fetching vacantes:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchVacantes();
  }, [oficioId]);

  if (loading) {
      return <div className="text-center py-4 text-sm text-muted-foreground">Cargando anuncios...</div>;
  }

  if (vacantes.length === 0) {
    return (
      <div className="text-center py-12 bg-muted/30 rounded-xl border border-dashed">
        <Briefcase className="h-10 w-10 mx-auto mb-3 text-muted-foreground opacity-50" />
        <p className="text-muted-foreground font-medium">No hay anuncios disponibles por el momento.</p>
      </div>
    );
  }

  const handleSave = async (vacanteId: number) => {
      try {
          const res = await fetch("/api/jobs/save", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ vacanteId }),
          });
          if (res.ok) {
              const data = await res.json();
              if (data.saved) {
                  alert("Empleo guardado en tu lista."); 
              } else {
                  alert("Empleo eliminado de guardados.");
              }
              // Ideally update local state to reflect change icon
          } else {
              // Redirect to login if 401
              if (res.status === 401) window.location.href = "/login";
          }
      } catch (error) {
          console.error("Error saving job:", error);
      }
  };

  return (
    <div className="space-y-4">
      {vacantes.map((vacante) => (
        <Card key={vacante.id} className="overflow-hidden border-l-4 border-l-primary shadow-sm hover:shadow-md transition-all">
          <CardContent className="p-5">
            <div className="flex flex-col gap-3">
               <div className="flex justify-between items-start">
                  <div>
                      <h4 className="font-bold text-lg text-primary">{vacante.titulo}</h4>
                      <p className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                        <Calendar className="h-3 w-3" /> Publicado el {new Date(vacante.creadoEn).toLocaleDateString()}
                      </p>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-primary"
                    onClick={() => handleSave(vacante.id)}
                  >
                    <Bookmark className="h-4 w-4" />
                  </Button>
               </div>
               
               <p className="text-sm text-muted-foreground line-clamp-3">
                  {vacante.descripcion}
               </p>

               {vacante.sueldo && (
                   <div className="flex items-center gap-1 text-sm font-medium text-green-600 bg-green-50 w-fit px-2 py-1 rounded">
                       <DollarSign className="h-4 w-4" /> {vacante.sueldo}
                   </div>
               )}

               <div className="pt-2">
                   <Button variant="outline" className="w-full" onClick={() => window.location.href = `/empleos?q=${encodeURIComponent(vacante.titulo)}`}>
                        Ver Detalles
                   </Button>
               </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
