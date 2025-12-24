"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Briefcase, User, Phone, Mail, MapPin, FileText, Download, Check, X, Loader2 } from "lucide-react";
import { optimizeImage } from "@/lib/utils";

interface Application {
  id: number;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  type: "DIGITAL" | "UPLOAD";
  digitalData: string | null; // JSON string
  fileUrl: string | null;
  createdAt: string;
  vacante: {
    titulo: string;
  };
  applicant: {
    id: number;
    name: string;
    email: string;
  };
}

export function EmployerApplications({ oficioId }: { oficioId?: number }) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);

  useEffect(() => {
    const fetchApplications = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      try {
        const query = new URLSearchParams({ role: "employer" });
        if (oficioId) query.append("oficioId", oficioId.toString());

        const res = await fetch(`/api/applications?${query.toString()}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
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
  }, [oficioId]);

  const handleStatusUpdate = async (id: number, status: "ACCEPTED" | "REJECTED") => {
    setProcessingId(id);
    try {
        const token = localStorage.getItem("token");
        const res = await fetch(`/api/applications/${id}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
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

  if (loading) return <div className="text-center py-10"><Loader2 className="animate-spin mx-auto" /></div>;

  if (applications.length === 0) {
    return (
        <div className="text-center py-12 border-2 border-dashed rounded-xl bg-muted/30">
            <p className="text-muted-foreground">Aún no has recibido solicitudes de empleo.</p>
        </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-lg mb-4">Solicitudes Recibidas ({applications.length})</h3>
      
      <div className="grid gap-4">
        {applications.map((app) => {
            const digitalData = app.digitalData ? JSON.parse(app.digitalData) : null;

            return (
                <Card key={app.id} className="overflow-hidden">
                    <CardContent className="p-6">
                        <div className="flex flex-col md:flex-row justify-between gap-4">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <h4 className="font-bold text-lg">{app.applicant.name}</h4>
                                    <Badge variant={app.status === 'ACCEPTED' ? 'default' : app.status === 'REJECTED' ? 'destructive' : 'secondary'}>
                                        {app.status === 'ACCEPTED' ? 'Aceptado' : app.status === 'REJECTED' ? 'Rechazado' : 'Pendiente'}
                                    </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground mb-2">
                                    Postulado para: <span className="font-medium text-foreground">{app.vacante.titulo}</span>
                                </p>
                                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                        <Mail className="h-3.5 w-3.5" /> {app.applicant.email}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <FileText className="h-3.5 w-3.5" /> {app.type === 'DIGITAL' ? 'Formulario Digital' : 'Archivo Subido'}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button variant="outline">Ver Solicitud</Button>
                                    </DialogTrigger>
                                    <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                                        <DialogHeader>
                                            <DialogTitle>Solicitud de {app.applicant.name}</DialogTitle>
                                        </DialogHeader>
                                        
                                        <div className="space-y-6 py-4">
                                            {app.type === 'DIGITAL' && digitalData ? (
                                                <div className="grid gap-4">
                                                    <div className="grid grid-cols-2 gap-4">
                                                        <div>
                                                            <label className="text-xs text-muted-foreground font-bold uppercase">Teléfono</label>
                                                            <p>{digitalData.phone}</p>
                                                        </div>
                                                        <div>
                                                            <label className="text-xs text-muted-foreground font-bold uppercase">Email</label>
                                                            <p>{digitalData.email}</p>
                                                        </div>
                                                        <div className="col-span-2">
                                                            <label className="text-xs text-muted-foreground font-bold uppercase">Dirección</label>
                                                            <p>{digitalData.address}</p>
                                                        </div>
                                                    </div>
                                                    
                                                    <div>
                                                        <label className="text-xs text-muted-foreground font-bold uppercase">Experiencia</label>
                                                        <p className="bg-muted/30 p-3 rounded-lg text-sm whitespace-pre-wrap">{digitalData.experience}</p>
                                                    </div>
                                                    
                                                    <div>
                                                        <label className="text-xs text-muted-foreground font-bold uppercase">Educación</label>
                                                        <p>{digitalData.education}</p>
                                                    </div>
                                                    
                                                    <div>
                                                        <label className="text-xs text-muted-foreground font-bold uppercase">Habilidades</label>
                                                        <p>{digitalData.skills}</p>
                                                    </div>
                                                </div>
                                            ) : app.fileUrl ? (
                                                <div className="text-center">
                                                    {app.fileUrl.match(/\.(jpeg|jpg|gif|png|webp)$/i) ? (
                                                        <div className="relative aspect-[3/4] w-full max-w-sm mx-auto bg-muted rounded-lg overflow-hidden border mb-4">
                                                            <img src={optimizeImage(app.fileUrl, 600)} alt="Solicitud" className="object-contain w-full h-full" />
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
                                                        <div className="bg-muted p-4 rounded-lg mb-4 max-w-sm mx-auto">
                                                            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                                                            <p className="text-sm font-medium">Vista previa no disponible</p>
                                                        </div>
                                                    )}
                                                    
                                                    <Button asChild variant="outline">
                                                        <a href={app.fileUrl} target="_blank" rel="noopener noreferrer">
                                                            <Download className="mr-2 h-4 w-4" /> Descargar Archivo Original
                                                        </a>
                                                    </Button>
                                                </div>
                                            ) : (
                                                <p className="text-red-500">Error: No hay datos de solicitud.</p>
                                            )}
                                        </div>
                                    </DialogContent>
                                </Dialog>

                                {app.status === 'PENDING' && (
                                    <>
                                        <Button 
                                            size="icon" 
                                            className="rounded-full bg-green-100 text-green-700 hover:bg-green-200 hover:text-green-800"
                                            onClick={() => handleStatusUpdate(app.id, 'ACCEPTED')}
                                            disabled={processingId === app.id}
                                        >
                                            {processingId === app.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                                        </Button>
                                        <Button 
                                            size="icon" 
                                            className="rounded-full bg-red-100 text-red-700 hover:bg-red-200 hover:text-red-800"
                                            onClick={() => handleStatusUpdate(app.id, 'REJECTED')}
                                            disabled={processingId === app.id}
                                        >
                                            {processingId === app.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            );
        })}
      </div>
    </div>
  );
}
