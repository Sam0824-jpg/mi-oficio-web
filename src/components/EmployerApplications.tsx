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
import { readPagedItems } from "@/lib/paged-list";
import { LoadMoreButton } from "@/components/LoadMoreButton";
import { toast } from "@/lib/toast";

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

export function EmployerApplications({ oficioId, vacanteId }: { oficioId?: number; vacanteId?: number }) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const query = new URLSearchParams({ role: "employer", limit: "20" });
        if (oficioId) query.append("oficioId", oficioId.toString());
        if (vacanteId) query.append("vacanteId", vacanteId.toString());

        const res = await fetch(`/api/applications?${query.toString()}`);
        if (res.ok) {
          setError(false);
          const page = readPagedItems<Application>(await res.json());
          setApplications(page.items);
          setNextCursor(page.nextCursor);
          setHasMore(page.hasMore);
        } else {
          setError(true);
          toast.error("No se pudieron cargar las solicitudes.");
        }
      } catch (error) {
        console.error("Error fetching applications", error);
        setError(true);
        toast.error("No se pudieron cargar las solicitudes.");
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, [oficioId, vacanteId]);

  const loadMore = async () => {
    if (!hasMore || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const query = new URLSearchParams({ role: "employer", limit: "20", cursor: nextCursor });
      if (oficioId) query.append("oficioId", oficioId.toString());
      if (vacanteId) query.append("vacanteId", vacanteId.toString());
      const res = await fetch(`/api/applications?${query.toString()}`);
      if (!res.ok) {
        toast.error("No se pudieron cargar más solicitudes.");
        return;
      }
      const page = readPagedItems<Application>(await res.json());
      setApplications((prev) => {
        const seen = new Set(prev.map((a) => a.id));
        return [...prev, ...page.items.filter((a) => !seen.has(a.id))];
      });
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (error) {
      console.error("Error fetching more applications", error);
      toast.error("No se pudieron cargar más solicitudes.");
    } finally {
      setLoadingMore(false);
    }
  };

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
        } else {
            const data = await res.json().catch(() => ({}));
            toast.error(typeof data.error === "string" ? data.error : "No se pudo actualizar la solicitud.");
        }
    } catch (error) {
        console.error("Error updating status", error);
        toast.error("No se pudo actualizar la solicitud.");
    } finally {
        setProcessingId(null);
    }
  };

  if (loading) return <div className="text-center py-10"><Loader2 className="animate-spin mx-auto" /></div>;

  if (error) {
    return (
        <div className="text-center py-12 border-2 border-dashed rounded-xl bg-muted/30">
            <p className="text-muted-foreground">No se pudieron cargar las solicitudes de empleo.</p>
        </div>
    );
  }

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
                                                    {/* 1. Datos Personales Completos */}
                                                    <div>
                                                        <label className="text-xs text-muted-foreground font-bold uppercase block mb-2 border-b pb-1">Datos Personales</label>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                                                            <div>
                                                                <span className="text-muted-foreground text-xs block">Nombre Completo</span>
                                                                <p className="font-medium">{digitalData.personal?.nombre} {digitalData.personal?.apellidoPaterno} {digitalData.personal?.apellidoMaterno}</p>
                                                            </div>
                                                            <div>
                                                                <span className="text-muted-foreground text-xs block">Teléfono / Email</span>
                                                                <p>{digitalData.personal?.telefono || 'N/A'}</p>
                                                                <p className="text-xs break-all">{digitalData.personal?.email}</p>
                                                            </div>
                                                            <div>
                                                                <span className="text-muted-foreground text-xs block">Dirección</span>
                                                                <p>{[digitalData.personal?.domicilio, digitalData.personal?.colonia, digitalData.personal?.municipio, digitalData.personal?.cp].filter(Boolean).join(", ") || 'N/A'}</p>
                                                            </div>
                                                            
                                                            {digitalData.personal?.edad && (
                                                                <div><span className="text-muted-foreground text-xs block">Edad</span> <p>{digitalData.personal.edad} años</p></div>
                                                            )}
                                                            {digitalData.personal?.sexo && (
                                                                <div><span className="text-muted-foreground text-xs block">Sexo</span> <p>{digitalData.personal.sexo}</p></div>
                                                            )}
                                                            {digitalData.personal?.fechaNacimiento && (
                                                                <div><span className="text-muted-foreground text-xs block">Fecha de Nacimiento</span> <p>{digitalData.personal.fechaNacimiento} {digitalData.personal.lugarNacimiento ? `(${digitalData.personal.lugarNacimiento})` : ''}</p></div>
                                                            )}
                                                            {digitalData.personal?.nacionalidad && (
                                                                <div><span className="text-muted-foreground text-xs block">Nacionalidad</span> <p>{digitalData.personal.nacionalidad}</p></div>
                                                            )}
                                                            {digitalData.personal?.estadoCivil && (
                                                                <div><span className="text-muted-foreground text-xs block">Estado Civil</span> <p>{digitalData.personal.estadoCivil}</p></div>
                                                            )}
                                                            {(digitalData.personal?.estatura || digitalData.personal?.peso) && (
                                                                <div><span className="text-muted-foreground text-xs block">Estatura / Peso</span> <p>{digitalData.personal.estatura || '-'} / {digitalData.personal.peso || '-'}</p></div>
                                                            )}
                                                            {digitalData.personal?.viveCon && (
                                                                <div><span className="text-muted-foreground text-xs block">Vive con</span> <p>{digitalData.personal.viveCon}</p></div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* 2. Documentación */}
                                                    {(digitalData.documentacion?.curp || digitalData.documentacion?.rfc || digitalData.documentacion?.nss) && (
                                                        <div>
                                                            <label className="text-xs text-muted-foreground font-bold uppercase block mb-2 border-b pb-1">Documentación</label>
                                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                                                {digitalData.documentacion?.curp && <div><span className="text-muted-foreground text-xs block">CURP</span> <p>{digitalData.documentacion.curp}</p></div>}
                                                                {digitalData.documentacion?.rfc && <div><span className="text-muted-foreground text-xs block">RFC</span> <p>{digitalData.documentacion.rfc}</p></div>}
                                                                {digitalData.documentacion?.nss && <div><span className="text-muted-foreground text-xs block">NSS</span> <p>{digitalData.documentacion.nss}</p></div>}
                                                                {digitalData.documentacion?.afore && <div><span className="text-muted-foreground text-xs block">AFORE</span> <p>{digitalData.documentacion.afore}</p></div>}
                                                                {digitalData.documentacion?.licencia && (
                                                                    <div className="col-span-2"><span className="text-muted-foreground text-xs block">Licencia de Manejo</span> <p>{digitalData.documentacion.licencia} {digitalData.documentacion.licenciaNo ? `- ${digitalData.documentacion.licenciaNo}` : ''}</p></div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* 3. Salud y Hábitos */}
                                                    {(digitalData.salud?.estadoSalud || digitalData.salud?.enfermedadCronica) && (
                                                        <div>
                                                            <label className="text-xs text-muted-foreground font-bold uppercase block mb-2 border-b pb-1">Salud y Hábitos</label>
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                                                <div><span className="text-muted-foreground text-xs block">Estado de Salud</span> <p>{digitalData.salud?.estadoSalud || 'No especificado'}</p></div>
                                                                {digitalData.salud?.enfermedadCronica && <div><span className="text-muted-foreground text-xs block">Enfermedad Crónica</span> <p>{digitalData.salud.enfermedadCronica}</p></div>}
                                                                {digitalData.salud?.deporte && <div><span className="text-muted-foreground text-xs block">Deporte</span> <p>{digitalData.salud.deporte}</p></div>}
                                                                {digitalData.salud?.pasatiempo && <div><span className="text-muted-foreground text-xs block">Pasatiempo</span> <p>{digitalData.salud.pasatiempo}</p></div>}
                                                                {digitalData.salud?.metaVida && <div className="col-span-2"><span className="text-muted-foreground text-xs block">Meta en la vida</span> <p>{digitalData.salud.metaVida}</p></div>}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* 4. Datos Generales / Económicos */}
                                                    {(digitalData.general?.ingresos || digitalData.general?.casaPropia) && (
                                                        <div>
                                                            <label className="text-xs text-muted-foreground font-bold uppercase block mb-2 border-b pb-1">Datos Económicos</label>
                                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                                                {digitalData.general?.ingresos && <div><span className="text-muted-foreground text-xs block">Ingresos Deseados</span> <p>{digitalData.general.ingresos}</p></div>}
                                                                {digitalData.general?.conyugeTrabaja && <div><span className="text-muted-foreground text-xs block">Cónyuge Trabaja</span> <p>{digitalData.general.conyugeTrabaja}</p></div>}
                                                                {digitalData.general?.casaPropia && <div><span className="text-muted-foreground text-xs block">Casa Propia/Renta</span> <p>{digitalData.general.casaPropia} {digitalData.general.renta ? `(${digitalData.general.renta})` : ''}</p></div>}
                                                                {digitalData.general?.auto && <div><span className="text-muted-foreground text-xs block">Automóvil</span> <p>{digitalData.general.auto}</p></div>}
                                                                {digitalData.general?.deudas && <div className="col-span-2"><span className="text-muted-foreground text-xs block">Deudas</span> <p>{digitalData.general.deudas}</p></div>}
                                                            </div>
                                                        </div>
                                                    )}
                                                    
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
      <LoadMoreButton hasMore={hasMore} loading={loadingMore} onClick={loadMore} />
    </div>
  );
}
