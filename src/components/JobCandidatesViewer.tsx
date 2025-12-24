
"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Mail, FileText, Download, Check, X, Loader2, ArrowLeft } from "lucide-react";
import { optimizeImage } from "@/lib/utils";

interface Application {
  id: number;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  type: "DIGITAL" | "UPLOAD";
  digitalData: string | null;
  fileUrl: string | null;
  createdAt: string;
  applicant: {
    id: number;
    name: string;
    email: string;
  };
}

export function JobCandidatesViewer({ vacanteId, jobTitle, onClose }: { vacanteId: number, jobTitle: string, onClose: () => void }) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const res = await fetch(`/api/applications?role=employer&vacanteId=${vacanteId}`);
        if (res.ok) {
          const data = await res.json();
          setApplications(data);
        }
      } catch (error) {
        console.error("Error fetching applications", error);
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, [vacanteId]);

  const handleStatusUpdate = async (id: number, status: "ACCEPTED" | "REJECTED") => {
    setProcessingId(id);
    try {
        const res = await fetch(`/api/applications/${id}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ status })
        });

        if (res.ok) {
            setApplications(prev => prev.map(app => 
                app.id === id ? { ...app, status } : app
            ));
        }
    } catch (error) {
        console.error("Error updating status", error);
    } finally {
        setProcessingId(null);
    }
  };

  if (loading) return <div className="py-10 text-center"><Loader2 className="animate-spin mx-auto" />Cargando candidatos...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Button variant="ghost" size="sm" onClick={onClose} className="p-0 h-8 w-8 rounded-full">
            <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
            <h3 className="font-semibold text-lg">{jobTitle}</h3>
            <p className="text-sm text-muted-foreground">{applications.length} Postulaciones</p>
        </div>
      </div>

      {applications.length === 0 ? (
        <div className="text-center py-8 border border-dashed rounded-lg">
            <p className="text-muted-foreground">Aún no hay candidatos para este empleo.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => {
              const digitalData = app.digitalData ? JSON.parse(app.digitalData) : null;
              return (
                <div key={app.id} className="border rounded-lg p-4 bg-card hover:bg-muted/10 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                        <div>
                            <p className="font-medium">{app.applicant.name}</p>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <Mail className="h-3 w-3" /> {app.applicant.email}
                            </p>
                        </div>
                        <Badge variant={app.status === 'ACCEPTED' ? 'default' : app.status === 'REJECTED' ? 'destructive' : 'outline'}>
                            {app.status === 'ACCEPTED' ? 'Aceptado' : app.status === 'REJECTED' ? 'Rechazado' : 'Pendiente'}
                        </Badge>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                         <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="secondary" size="sm" className="h-8 text-xs">
                                    <FileText className="h-3 w-3 mr-1" /> Ver Solicitud
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-xl max-h-[80vh] overflow-y-auto">
                                <DialogHeader>
                                    <DialogTitle>Solicitud de {app.applicant.name}</DialogTitle>
                                </DialogHeader>
                                <div className="py-4 space-y-4">
                                     {app.type === 'DIGITAL' && digitalData ? (
                                        <div className="grid gap-4 text-sm">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="font-bold text-xs uppercase text-muted-foreground">Teléfono</label>
                                                    <p>{digitalData.phone}</p>
                                                </div>
                                                <div>
                                                    <label className="font-bold text-xs uppercase text-muted-foreground">Dirección</label>
                                                    <p>{digitalData.address}</p>
                                                </div>
                                            </div>
                                            <div>
                                                <label className="font-bold text-xs uppercase text-muted-foreground">Experiencia</label>
                                                <p className="whitespace-pre-wrap bg-muted/20 p-2 rounded">{digitalData.experience}</p>
                                            </div>
                                            <div>
                                                <label className="font-bold text-xs uppercase text-muted-foreground">Educación</label>
                                                <p>{digitalData.education}</p>
                                            </div>
                                            <div>
                                                <label className="font-bold text-xs uppercase text-muted-foreground">Habilidades</label>
                                                <p>{digitalData.skills}</p>
                                            </div>
                                        </div>
                                     ) : app.fileUrl ? (
                                        <div className="text-center">
                                            {/* Preview Logic */}
                                            {app.fileUrl.match(/\.(jpeg|jpg|gif|png|webp)$/i) ? (
                                                <div className="relative w-full rounded-lg overflow-hidden border mb-4">
                                                    <img 
                                                        src={optimizeImage(app.fileUrl, 800)} 
                                                        alt="Documento Adjunto" 
                                                        className="w-full h-auto object-contain max-h-[500px]" 
                                                    />
                                                </div>
                                            ) : app.fileUrl.match(/\.pdf$/i) ? (
                                                <div className="w-full h-[500px] mb-4 border rounded-lg overflow-hidden bg-muted">
                                                    <iframe 
                                                        src={app.fileUrl} 
                                                        className="w-full h-full" 
                                                        title="Vista previa del PDF"
                                                    />
                                                </div>
                                            ) : (
                                                <div className="bg-muted p-4 rounded-lg mb-4">
                                                    <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                                                    <p className="text-sm font-medium">Vista previa no disponible</p>
                                                </div>
                                            )}

                                            <Button asChild>
                                                <a href={app.fileUrl} target="_blank" rel="noopener noreferrer">
                                                    <Download className="mr-2 h-4 w-4" /> Download Original
                                                </a>
                                            </Button>
                                        </div>
                                     ) : <p className="text-red-500 text-sm">Error en datos de solicitud</p>}
                                </div>
                            </DialogContent>
                         </Dialog>

                         {app.status === 'PENDING' && (
                             <div className="flex gap-1">
                                <Button 
                                    size="sm" 
                                    className="h-8 w-8 p-0 rounded-full bg-green-100 text-green-700 hover:bg-green-200"
                                    onClick={() => handleStatusUpdate(app.id, 'ACCEPTED')}
                                    disabled={processingId === app.id}
                                >
                                    {processingId === app.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                                </Button>
                                <Button 
                                    size="sm" 
                                    className="h-8 w-8 p-0 rounded-full bg-red-100 text-red-700 hover:bg-red-200"
                                    onClick={() => handleStatusUpdate(app.id, 'REJECTED')}
                                    disabled={processingId === app.id}
                                >
                                    {processingId === app.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}
                                </Button>
                             </div>
                         )}
                    </div>
                </div>
              );
          })}
        </div>
      )}
    </div>
  );
}
