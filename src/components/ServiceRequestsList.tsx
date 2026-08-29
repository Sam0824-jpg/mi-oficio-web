"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Check, X, Clock, User, Briefcase, Calendar, Trash2, Plus, Bell } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/ConfirmDialog";


interface ServiceRequest {
    id: number;
    description: string;
    status: string; // 'PENDING' | 'PROPOSED' | 'SCHEDULED' | 'ACCEPTED' | 'REJECTED'
    createdAt: string;
    proposedDates?: string; // JSON string
    scheduledDate?: string;
    oficio: { titulo: string };
    client: { name: string; email: string };
}

export function ServiceRequestsList({ role, oficioId }: { role: 'USER' | 'OWNER'; oficioId?: number }) {
    const [requests, setRequests] = useState<ServiceRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState<number | null>(null);
    const [deleting, setDeleting] = useState<number | null>(null);
    
    // Proposal State
    // Proposal State
    const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
    const [proposedDates, setProposedDates] = useState<string[]>([""]);
    const [isProposalDialogOpen, setIsProposalDialogOpen] = useState(false);

    const [error, setError] = useState("");

    // Notification Dialog State
    const [pendingScheduleDate, setPendingScheduleDate] = useState<string | null>(null);
    const [pendingRequestId, setPendingRequestId] = useState<number | null>(null);
    // Removed old notification dialog state
    
    // Success / Redirect Dialog State
    const [isSuccessDialogOpen, setIsSuccessDialogOpen] = useState(false);
    const [successDate, setSuccessDate] = useState<string | null>(null);
    const router = useRouter();

    const handleInitialConfirm = async (requestId: number, dateStr: string) => {
        // Immediate confirmation
         await handleStatusUpdate(requestId, 'SCHEDULED', { 
            scheduledDate: dateStr
        });
        setSuccessDate(dateStr);
        setIsSuccessDialogOpen(true);
    };

    const fetchRequests = async () => {
        setLoading(true);
        setError("");
        try {
            const query = new URLSearchParams({ role: role.toLowerCase() });
            if (oficioId) query.append("oficioId", oficioId.toString());

            const res = await fetch(`/api/requests?${query.toString()}`);
            
            if (res.ok) {
                const data = await res.json();
                setRequests(data);
            } else {
                const err = await res.json();
                setError(err.error || "Error al cargar solicitudes");
            }
        } catch (error) {
            console.error("Error fetching requests:", error);
            setError("Error de conexión");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, [role, oficioId]);

    const handleStatusUpdate = async (id: number, status: string, extraData?: any) => {
        setUpdating(id);
        try {
            const res = await fetch(`/api/requests/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status, ...extraData })
            });

            if (res.ok) {
                if (status === 'REJECTED') {
                   // Keep it in list but mark specific status, user can delete later
                   setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
                } else {
                    setRequests(prev => prev.map(r => r.id === id ? { ...r, status, ...extraData } : r));
                }
                
                if (status === 'PROPOSED') setIsProposalDialogOpen(false);
            }
        } catch (error) {
            console.error("Error updating status:", error);
        } finally {
            setUpdating(null);
        }
    };

    const [requestToDelete, setRequestToDelete] = useState<number | null>(null);
    const [rejectTarget, setRejectTarget] = useState<{ id: number; kind: "request" | "proposal" } | null>(null);

    const confirmDelete = async () => {
        if (!requestToDelete) return;
        setDeleting(requestToDelete);
        try {
            const res = await fetch(`/api/requests/${requestToDelete}`, {
                method: 'DELETE'
            });

            if (res.ok) {
                setRequests(prev => prev.filter(r => r.id !== requestToDelete));
            }
        } catch (error) {
            console.error("Error deleting request:", error);
        } finally {
            setDeleting(null);
            setRequestToDelete(null);
        }
    };

    const handleSendProposal = async () => {
        const validDates = proposedDates.filter(d => d.trim() !== "");
        if (!selectedRequest || validDates.length === 0) return;
        
        await handleStatusUpdate(selectedRequest.id, 'PROPOSED', { proposedDates: JSON.stringify(validDates) });
    };

    if (loading) {
        return <div className="py-8 text-center text-muted-foreground">Cargando solicitudes...</div>;
    }

    if (error) {
        return (
             <div className="py-8 text-center text-red-500">
                <p>{error}</p>
                <Button variant="link" onClick={fetchRequests}>Reintentar</Button>
            </div>
        );
    }

    if (requests.length === 0) {
        return (
            <Card className="rounded-3xl border-dashed bg-secondary/5">
                <CardContent className="p-8 text-center text-muted-foreground">
                    <p>No tienes solicitudes {role === 'OWNER' ? 'recibidas' : 'enviadas'}.</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="rounded-3xl border-muted/60 shadow-sm">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" /> 
                    {role === 'OWNER' ? 'Solicitudes Recibidas' : 'Mis Solicitudes Enviadas'}
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {requests.map((req) => (
                    <div key={req.id} className="p-4 rounded-2xl border bg-card hover:bg-accent/5 transition-colors group relative">
                        
                        {/* Status Badge & Delete Button Row */}
                        <div className="flex justify-between items-start mb-2">
                            <div>
                                <h4 className="font-semibold flex items-center gap-2">
                                    {role === 'OWNER' ? (
                                        <><User className="h-4 w-4 text-muted-foreground" /> {req.client.name}</>
                                    ) : (
                                        <><Briefcase className="h-4 w-4 text-muted-foreground" /> {req.oficio.titulo}</>
                                    )}
                                </h4>
                                <p className="text-xs text-muted-foreground">
                                    {new Date(req.createdAt).toLocaleDateString()}
                                </p>
                            </div>

                            <div className="flex flex-col items-end gap-2">
                                <div className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wide shrink-0 ${
                                    req.status === 'SCHEDULED' || req.status === 'ACCEPTED' ? 'bg-green-50 text-green-700 border-green-200' :
                                    req.status === 'REJECTED' ? 'bg-red-50 text-red-700 border-red-200' :
                                    req.status === 'PROPOSED' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                    'bg-yellow-50 text-yellow-700 border-yellow-200'
                                }`}>
                                    {req.status === 'SCHEDULED' ? 'AGENDADO' :
                                     req.status === 'ACCEPTED' ? 'ACEPTADO' :
                                     req.status === 'PROPOSED' ? 'PROPUESTA' :
                                     req.status === 'REJECTED' ? 'RECHAZADO' : 'PENDIENTE'}
                                </div>

                                {/* DELETE OPTION: Always available */}
                                    <button 
                                        onClick={() => setRequestToDelete(req.id)}
                                        disabled={deleting === req.id}
                                        className="text-muted-foreground hover:text-red-500 transition-colors p-1"
                                        title="Eliminar del historial"
                                    >
                                        {deleting === req.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                                    </button>
                            </div>
                        </div>
                        
                        <p className="text-sm text-muted-foreground bg-muted/30 p-3 rounded-xl mb-3">
                            &quot;{req.description}&quot;
                        </p>

                        {/* --- ACTIONS FOR OWNER --- */}
                        {role === 'OWNER' && req.status === 'PENDING' && (
                            <div className="grid grid-cols-2 gap-3 mt-4">
                                <Button 
                                    variant="outline" 
                                    className="w-full rounded-xl text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 h-9 text-xs px-2 flex items-center justify-center gap-2"
                                    onClick={() => setRejectTarget({ id: req.id, kind: "request" })}
                                    disabled={updating === req.id}
                                >
                                    {updating === req.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                                    <span className="truncate">Rechazar</span>
                                </Button>
                                <Button 
                                    className="w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 h-9 text-xs px-2 font-semibold flex items-center justify-center gap-2"
                                    onClick={() => {
                                        setSelectedRequest(req);
                                        setIsProposalDialogOpen(true);
                                    }}
                                    disabled={updating === req.id}
                                >
                                    {updating === req.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Calendar className="h-3.5 w-3.5" />}
                                    <span className="truncate">Agendar</span>
                                </Button>
                            </div>
                        )}

                        {role === 'OWNER' && (req.status === 'PROPOSED' || req.status === 'SCHEDULED') && (
                            <div className="text-sm text-muted-foreground bg-secondary/10 p-2 rounded-lg mt-2">
                                {req.status === 'SCHEDULED' ? (
                                    <p className="text-green-600 font-medium">
                                        <Check className="inline h-4 w-4 mr-1" />
                                        Cita agendada para: {new Date(req.scheduledDate!.endsWith('Z') ? req.scheduledDate!.slice(0, -1) : req.scheduledDate!).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}
                                    </p>
                                ) : (
                                    <p className="text-blue-600">
                                        Has enviado una propuesta de fechas. Esperando confirmación del cliente.
                                    </p>
                                )}
                            </div>
                        )}
                        
                        {/* --- ACTIONS FOR USER --- */}
                        {role === 'USER' && req.status === 'PROPOSED' && req.proposedDates && (
                            <div className="mt-4 animate-in fade-in slide-in-from-top-3">
                                {/* Warning / Instruction */}
                                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4 flex gap-3 text-amber-800 text-xs">
                                    <div className="shrink-0 mt-0.5">
                                        <Clock className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <p className="font-bold mb-1">Selecciona una fecha</p>
                                        <p className="text-amber-800/90 leading-relaxed">
                                            Al confirmar una fecha, las demás propuestas se desestimarán.
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    {JSON.parse(req.proposedDates).map((dateStr: string, idx: number) => {
                                        const date = new Date(dateStr);
                                        return (
                                            <div key={idx} className="group relative bg-card hover:border-primary/50 transition-all duration-200 border rounded-2xl p-3 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-3">
                                                <div className="flex items-center gap-3 w-full sm:w-auto">
                                                    <div className="bg-primary/10 text-primary h-10 w-10 rounded-full flex items-center justify-center shrink-0">
                                                        <Calendar className="h-5 w-5" />
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-sm capitalize text-foreground">
                                                            {date.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
                                                        </span>
                                                        <span className="text-muted-foreground text-xs font-medium">
                                                            {date.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                    </div>
                                                </div>
                                                
                                                <Button 
                                                    className="h-8 px-4 w-auto rounded-full bg-blue-600 text-white hover:bg-blue-700 font-medium text-xs shadow-sm hover:scale-105 transition-all"
                                                    onClick={() => handleInitialConfirm(req.id, dateStr)}
                                                    disabled={updating === req.id}
                                                >
                                                    {updating === req.id ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <Check className="h-3 w-3 mr-2" />}
                                                    Confirmar
                                                </Button>
                                            </div>
                                        );
                                    })}

                                </div>
                                
                                <div className="mt-4 flex justify-center">
                                    <Button 
                                        variant="ghost" 
                                        className="text-red-500 hover:text-red-700 hover:bg-red-50 text-xs gap-2 h-8"
                                        onClick={() => setRejectTarget({ id: req.id, kind: "proposal" })}
                                        disabled={updating === req.id}
                                    >
                                        <X className="h-3.5 w-3.5" />
                                        Rechazar Propuesta
                                    </Button>
                                </div>
                            </div>
                        )}

                        {role === 'USER' && req.status === 'SCHEDULED' && (
                            <div className="text-sm text-green-600 font-medium flex items-center gap-2 bg-green-50 p-2 rounded-lg mt-2">
                                <Check className="h-4 w-4" /> Cita confirmada para el {new Date(req.scheduledDate!.endsWith('Z') ? req.scheduledDate!.slice(0, -1) : req.scheduledDate!).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}
                            </div>
                        )}
                    </div>
                ))}

                {/* PROPOSAL DIALOG */}
                <Dialog open={isProposalDialogOpen} onOpenChange={setIsProposalDialogOpen}>
                    <DialogContent className="sm:max-w-md rounded-3xl">
                        <DialogHeader>
                            <DialogTitle className="text-center text-xl font-bold">Proponer Fechas</DialogTitle>
                            <DialogDescription className="text-center text-muted-foreground">
                                Selecciona 1 o 2 opciones de fechas y horas disponibles.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="py-4 space-y-4">
                            {proposedDates.map((date, index) => (
                                <div key={index} className="space-y-2">
                                    <Label className="font-semibold ml-1">Opción {index + 1}</Label>
                                    <div className="relative flex items-center gap-2">
                                        <div className="relative flex-1">
                                            <Input 
                                                type="datetime-local" 
                                                value={date}
                                                onChange={(e) => {
                                                    const newDates = [...proposedDates];
                                                    newDates[index] = e.target.value;
                                                    setProposedDates(newDates);
                                                }}
                                                className="rounded-2xl h-12 pr-10 border-muted/60 shadow-sm focus:ring-primary/20"
                                            />
                                            {date && (
                                                <button 
                                                    onClick={() => {
                                                        const newDates = [...proposedDates];
                                                        newDates[index] = "";
                                                        setProposedDates(newDates);
                                                    }}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded-full hover:bg-muted transition-colors"
                                                >
                                                    <X className="h-4 w-4" />
                                                </button>
                                            )}
                                        </div>
                                        
                                        {/* Remove Option Button (if more than 1) */}
                                        {proposedDates.length > 1 && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => {
                                                    const newDates = proposedDates.filter((_, i) => i !== index);
                                                    setProposedDates(newDates);
                                                }}
                                                className="text-red-500 hover:text-red-600 hover:bg-red-50 h-12 w-12 shrink-0 rounded-xl"
                                                title="Eliminar opción"
                                            >
                                                <Trash2 className="h-5 w-5" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}

                            {/* Add Option Button */}
                            <Button
                                variant="outline"
                                onClick={() => setProposedDates([...proposedDates, ""])}
                                className="w-full rounded-2xl h-12 border-dashed border-2 text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-primary/5 transition-all gap-2"
                            >
                                <Plus className="h-4 w-4" /> Agregar otra opción
                            </Button>
                        </div>
                        <DialogFooter className="flex-col gap-2 sm:gap-0">
                            <Button 
                                onClick={handleSendProposal} 
                                disabled={proposedDates.filter(d => d.trim() !== "").length === 0 || updating === selectedRequest?.id}
                                className="w-full rounded-full h-12 text-base font-semibold shadow-md"
                            >
                                {updating === selectedRequest?.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Enviar Propuesta
                            </Button>
                             <Button 
                                variant="outline" 
                                onClick={() => setIsProposalDialogOpen(false)}
                                className="w-full rounded-full h-12 border-muted/40"
                            >
                                Cancelar
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <AlertDialog open={isSuccessDialogOpen} onOpenChange={setIsSuccessDialogOpen}>
                    <AlertDialogContent className="rounded-3xl">
                        <AlertDialogHeader>
                             <div className="mx-auto bg-green-100 p-3 rounded-full mb-2">
                                <Check className="h-6 w-6 text-green-600" />
                            </div>
                            <AlertDialogTitle className="text-center text-xl">¡Cita Agendada!</AlertDialogTitle>
                            <AlertDialogDescription className="text-center text-muted-foreground">
                                Tu cita ha sido confirmada correctamente. Se enviará un recordatorio automático un día antes.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter className="flex-col gap-2 sm:gap-0 mt-4">
                            <Button
                                onClick={() => setIsSuccessDialogOpen(false)}
                                className="w-full rounded-full h-11 bg-primary text-primary-foreground hover:bg-primary/90"
                            >
                                Entendido
                            </Button>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>

                <AlertDialog open={!!requestToDelete} onOpenChange={(open) => !open && setRequestToDelete(null)}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Eliminar solicitud?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta acción eliminará permanentemente la solicitud de tu historial. Esta acción no se puede deshacer.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction 
                                onClick={(e) => { e.preventDefault(); confirmDelete(); }} 
                                className="bg-red-600 text-white hover:bg-red-700"
                                disabled={!!deleting}
                            >
                                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Eliminar"}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>

                <ConfirmDialog
                    open={rejectTarget !== null}
                    onOpenChange={(open) => { if (!open) setRejectTarget(null); }}
                    title={rejectTarget?.kind === "proposal" ? "¿Rechazar la propuesta?" : "¿Rechazar esta solicitud?"}
                    description={rejectTarget?.kind === "proposal"
                        ? "Esto cancelará la solicitud."
                        : "Se notificará al cliente."}
                    confirmLabel="Rechazar"
                    loading={updating !== null}
                    onConfirm={async () => {
                        if (!rejectTarget) return;
                        await handleStatusUpdate(rejectTarget.id, "REJECTED");
                        setRejectTarget(null);
                    }}
                />
            </CardContent>
        </Card>
    );
}

