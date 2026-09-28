"use client";

import { useState, useEffect, useRef } from "react";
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
import { loginWithCallback } from "@/lib/safe-callback-url";
import { parseJson } from "@/lib/parse-json";
import { DigitalApplicationDetails, type DigitalApplicationData } from "@/components/DigitalApplicationDetails";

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
  const statusBusyRef = useRef(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const query = new URLSearchParams({ role: "employer", limit: "20" });
        if (oficioId) query.append("oficioId", oficioId.toString());
        if (vacanteId) query.append("vacanteId", vacanteId.toString());

        const res = await fetch(`/api/applications?${query.toString()}`);
        if (res.status === 401) {
          window.location.href = loginWithCallback();
          return;
        }
        if (res.ok) {
          setError(false);
          const page = readPagedItems<Application>(await res.json());
          setApplications(page.items);
          setNextCursor(page.nextCursor);
          setHasMore(page.hasMore);
        } else {
          setError(true);
          const data = await res.json().catch(() => ({}));
          toast.error(typeof data.error === "string" ? data.error : "No se pudieron cargar las solicitudes.");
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
      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudieron cargar más solicitudes.");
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
    if (processingId !== null || statusBusyRef.current) return;
    statusBusyRef.current = true;
    setProcessingId(id);
    try {
        const res = await fetch(`/api/applications/${id}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ status })
        });

        if (res.status === 401) {
            window.location.href = loginWithCallback();
            return;
        }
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
        statusBusyRef.current = false;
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
            const digitalData = parseJson<DigitalApplicationData | null>(app.digitalData, null);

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
                                                <DigitalApplicationDetails data={digitalData} />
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
