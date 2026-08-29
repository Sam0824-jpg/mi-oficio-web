"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Search, Plus } from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { toast } from "@/lib/toast";
import { EmpleoCard } from "@/components/empleos/EmpleoCard";
import { MisEmpleosDialog } from "@/components/empleos/MisEmpleosDialog";
import type { Vacante } from "@/components/empleos/types";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export default function EmpleosPage() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const vacanteIdParam = searchParams.get('vacanteId');
  const [searchTerm, setSearchTerm] = useState("");
  const [empleos, setEmpleos] = useState<Vacante[]>([]);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [jobToDelete, setJobToDelete] = useState<number | null>(null);
  const [canPostJobs, setCanPostJobs] = useState(false);
  const [maxJobsPerWeek, setMaxJobsPerWeek] = useState(0);
  const [jobsCreatedCount, setJobsCreatedCount] = useState(0);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/vacantes')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setEmpleos(data);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Error loading vacantes:", err);
        setLoading(false);
      });

    // Check if user can post jobs
    if (session?.user) {
      fetch('/api/users/me')
        .then(res => res.json())
        .then(data => {
          if (data.user?.subscriptions) {
            const activePlan = getUserActivePlan(data.user);
            const features = getSubscriptionFeatures(activePlan);
            setCanPostJobs(features.canPostJobs);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setMaxJobsPerWeek((features as any).maxJobsPerWeek || 0);
            if (data.usage?.jobsLastWeek !== undefined) {
                setJobsCreatedCount(data.usage.jobsLastWeek);
            }
          }
        })
        .catch(err => console.error(err));
    }
  }, [session]);

  // Scroll to vacante if params exist
  useEffect(() => {
    if (vacanteIdParam && empleos.length > 0) {
        // slight delay to ensure render
        setTimeout(() => {
            const element = document.getElementById(`vacante-${vacanteIdParam}`);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                element.classList.add('ring-2', 'ring-primary'); // Highlight
                setTimeout(() => element.classList.remove('ring-2', 'ring-primary'), 3000);
            }
        }, 500);
    }
  }, [vacanteIdParam, empleos]);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/vacantes/${id}`, {
        method: "DELETE"
      });

      if (res.ok) {
        setEmpleos(prev => prev.filter(v => v.id !== id));
        setJobToDelete(null);
      } else {
        toast.error("Error al eliminar el empleo.");
      }
    } catch (error) {
      console.error("Error deleting vacante:", error);
      toast.error("Error de conexión.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleSave = async (e: React.MouseEvent, vacanteId: number) => {
      e.preventDefault(); // prevent link navigation if inside link
      
      // Optimistic update
      setEmpleos(prev => prev.map(emp => {
          if (emp.id === vacanteId) {
             const isSaved = emp.savedBy && emp.savedBy.length > 0;
             return {
                 ...emp,
                 savedBy: isSaved ? [] : [{ id: 0 }] // toggle
             };
          }
          return emp;
      }));

      try {
          const res = await fetch('/api/vacantes/save', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ vacanteId })
          });
          if (!res.ok) throw new Error("Failed to save");
      } catch (err) {
          console.error(err);
          // Revert if failed (could do, but for simple UI maybe not strictly necessary unless error is frequent)
      }
  };

  const filteredEmpleos = empleos.filter(empleo => 
    empleo.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    empleo.oficio.titulo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calculate stats for current user
  // Note: This only counts ACTIVE jobs visible on the board.
  const myUserId = session?.user?.id ? parseInt(session.user.id as string) : null;
  const myJobs = empleos.filter(e => e.oficio.ownerId === myUserId);
  const myApplicationsCount = myJobs.reduce((acc, job) => acc + (job._count?.applications || 0), 0);

  return (
    <div className="container mx-auto py-16 px-4 md:px-6 min-h-screen">
      <div className="text-center mb-12">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Bolsa de Trabajo</h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Explora las últimas ofertas de empleo y encuentra tu próxima oportunidad laboral.
        </p>
      </div>

      {/* Search Bar */}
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

      {/* Action Buttons */}
      <div className="max-w-2xl mx-auto mb-8 w-full flex items-center justify-between gap-4">
          {/* Mis Empleos - Left */}
          {canPostJobs && (
            <MisEmpleosDialog
              jobs={myJobs}
              deletingId={deletingId}
              onRequestDelete={setJobToDelete}
            />
          )}

          {/* Spacer if not logged in to keep Publicar on right? Or just justify-end? justify-between handles it if one is missing but we want Publicar on right. */}
          {!session?.user && <div />}

          {/* Publicar Empleo - Right - Only show if user has permission */}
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
