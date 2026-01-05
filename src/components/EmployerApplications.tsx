"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Briefcase, User, Phone, Mail, MapPin, FileText, Download, Check, X, Loader2 } from "lucide-react";
import { optimizeImage } from "@/lib/utils";
import { ApplicationFilePreview } from "@/components/ApplicationFilePreview";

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
      try {
        const query = new URLSearchParams({ role: "employer" });
        if (oficioId) query.append("oficioId", oficioId.toString());

        const res = await fetch(`/api/applications?${query.toString()}`);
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
        const res = await fetch(`/api/applications/${id}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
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
      {/* Header removed as it is redundant in the modal */}
      
      <div className="grid gap-4">
        {applications.map((app) => {
            const digitalData = app.digitalData ? JSON.parse(app.digitalData) : null;

            return (
                <Card key={app.id} className="overflow-hidden">
                    <CardContent className="p-4 sm:p-6">
                        <div className="flex flex-col gap-4">
                            <div>
                                <div className="flex flex-wrap items-center gap-2 mb-2">
                                    <h4 className="font-bold text-lg leading-tight">{app.applicant.name}</h4>
                                    <Badge variant={app.status === 'ACCEPTED' ? 'default' : app.status === 'REJECTED' ? 'destructive' : 'secondary'} className="shrink-0">
                                        {app.status === 'ACCEPTED' ? 'Aceptado' : app.status === 'REJECTED' ? 'Rechazado' : 'Pendiente'}
                                    </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground mb-3">
                                    Postulado para: <span className="font-medium text-foreground">{app.vacante.titulo}</span>
                                </p>
                                <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                                    <span className="flex items-center gap-2 break-all">
                                        <Mail className="h-3.5 w-3.5 shrink-0" /> {app.applicant.email}
                                    </span>
                                    <span className="flex items-center gap-2">
                                        <FileText className="h-3.5 w-3.5 shrink-0" /> {app.type === 'DIGITAL' ? 'Formulario Digital' : 'Archivo Subido'}
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 pt-2">
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button variant="outline" size="sm" className="h-9">Ver Solicitud</Button>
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
                                                            <p>{digitalData.personal?.telefono || 'N/A'}</p>
                                                        </div>
                                                        <div>
                                                            <label className="text-xs text-muted-foreground font-bold uppercase">Email</label>
                                                            <p className="break-all">{digitalData.personal?.email || 'N/A'}</p>
                                                        </div>
                                                        <div className="col-span-2">
                                                            <label className="text-xs text-muted-foreground font-bold uppercase">Dirección</label>
                                                            <p>{[digitalData.personal?.domicilio, digitalData.personal?.colonia, digitalData.personal?.municipio].filter(Boolean).join(", ") || 'N/A'}</p>
                                                        </div>
                                                    </div>
                                                    
                                                    <div>
                                                        <label className="text-xs text-muted-foreground font-bold uppercase block mb-1">Experiencia Laboral</label>
                                                        <div className="bg-muted/30 p-3 rounded-lg text-sm space-y-2">
                                                            {digitalData.empleo?.ultimoEmpleo?.compania ? (
                                                                <div>
                                                                    <p className="font-semibold">{digitalData.empleo.ultimoEmpleo.puesto}</p>
                                                                    <p className="text-xs text-muted-foreground">{digitalData.empleo.ultimoEmpleo.compania} | {digitalData.empleo.ultimoEmpleo.fechas}</p>
                                                                    {digitalData.empleo.ultimoEmpleo.motivo && <p className="text-xs mt-1">Motivo separación: {digitalData.empleo.ultimoEmpleo.motivo}</p>}
                                                                </div>
                                                            ) : <p className="text-muted-foreground">Sin experiencia registrada</p>}
                                                            
                                                            {digitalData.empleo?.penultimoEmpleo?.compania && (
                                                                <div className="border-t pt-2 mt-2">
                                                                    <p className="font-semibold">{digitalData.empleo.penultimoEmpleo.puesto}</p>
                                                                    <p className="text-xs text-muted-foreground">{digitalData.empleo.penultimoEmpleo.compania} | {digitalData.empleo.penultimoEmpleo.fechas}</p>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    
                                                    <div>
                                                        <label className="text-xs text-muted-foreground font-bold uppercase block mb-1">Educación</label>
                                                        <div className="bg-muted/30 p-3 rounded-lg text-sm">
                                                            {Object.entries(digitalData.escolaridad || {}).map(([nivel, info]: [string, any]) => (
                                                                info?.nombre ? (
                                                                    <div key={nivel} className="mb-2 last:mb-0">
                                                                        <span className="capitalize font-semibold text-xs text-primary">{nivel}:</span> {info.nombre} {info.titulo ? `(${info.titulo})` : ''}
                                                                    </div>
                                                                ) : null
                                                            ))}
                                                            {!Object.values(digitalData.escolaridad || {}).some((s: any) => s?.nombre) && <p className="text-muted-foreground">Sin información escolar</p>}
                                                        </div>
                                                    </div>
                                                    
                                                    <div>
                                                        <label className="text-xs text-muted-foreground font-bold uppercase block mb-1">Habilidades y Conocimientos</label>
                                                        <div className="bg-muted/30 p-3 rounded-lg text-sm space-y-1">
                                                            {digitalData.conocimientos?.idiomas && <p><span className="font-semibold">Idiomas:</span> {digitalData.conocimientos.idiomas}</p>}
                                                            {digitalData.conocimientos?.software && <p><span className="font-semibold">Software:</span> {digitalData.conocimientos.software}</p>}
                                                            {digitalData.conocimientos?.maquinaria && <p><span className="font-semibold">Maquinaria:</span> {digitalData.conocimientos.maquinaria}</p>}
                                                            {!digitalData.conocimientos?.idiomas && !digitalData.conocimientos?.software && !digitalData.conocimientos?.maquinaria && <p className="text-muted-foreground">Sin habilidades registradas</p>}
                                                        </div>
                                                    </div>
                                                </div>
                                            ) : app.fileUrl ? (
                                                <ApplicationFilePreview url={app.fileUrl} />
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
                                            className="h-9 w-9 rounded-full bg-green-100 text-green-700 hover:bg-green-200 hover:text-green-800 border border-green-200 shadow-sm"
                                            onClick={() => handleStatusUpdate(app.id, 'ACCEPTED')}
                                            disabled={processingId === app.id}
                                        >
                                            {processingId === app.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                                        </Button>
                                        <Button 
                                            size="icon" 
                                            className="h-9 w-9 rounded-full bg-red-100 text-red-700 hover:bg-red-200 hover:text-red-800 border border-red-200 shadow-sm"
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
