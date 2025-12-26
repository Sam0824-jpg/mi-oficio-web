"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Check, X, Clock, User, Briefcase, Calendar } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
    
    // Proposal State
    const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
    const [proposedDateOne, setProposedDateOne] = useState("");
    const [proposedDateTwo, setProposedDateTwo] = useState("");
    const [isProposalDialogOpen, setIsProposalDialogOpen] = useState(false);

    const [error, setError] = useState("");

    const fetchRequests = async () => {
        setLoading(true);
        setError("");
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                // Temporary: Try fetching without token if session cookie handles it?
                // Actually the API uses `auth()`, which uses cookies. Token header might be redundant or for JWT flow.
                // Let's rely on cookie (standard NextAuth).
            }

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
            // const token = localStorage.getItem('token'); // Removed legacy token
            
            // If rejecting, optimistically remove it from the list or update status
            // User requested "se elimine", so we filter it out if status is REJECTED
            
            const res = await fetch(`/api/requests/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    // 'Authorization': `Bearer ${token}` // Auth handled by session cookie
                },
                body: JSON.stringify({ status, ...extraData })
            });

            if (res.ok) {
                if (status === 'REJECTED') {
                    setRequests(prev => prev.filter(r => r.id !== id));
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

    const handleSendProposal = async () => {
        if (!selectedRequest || !proposedDateOne) return;
        
        const dates = [proposedDateOne];
        if (proposedDateTwo) dates.push(proposedDateTwo);

        await handleStatusUpdate(selectedRequest.id, 'PROPOSED', { proposedDates: JSON.stringify(dates) });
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
                    <div key={req.id} className="p-4 rounded-2xl border bg-card hover:bg-accent/5 transition-colors">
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
                            <div className={`px-3 py-1 rounded-full text-xs font-bold border ${
                                req.status === 'SCHEDULED' || req.status === 'ACCEPTED' ? 'bg-green-100 text-green-700 border-green-200' :
                                req.status === 'REJECTED' ? 'bg-red-100 text-red-700 border-red-200' :
                                req.status === 'PROPOSED' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                                'bg-yellow-100 text-yellow-700 border-yellow-200'
                            }`}>
                                {req.status === 'SCHEDULED' ? 'AGENDADO' :
                                 req.status === 'ACCEPTED' ? 'ACEPTADO' :
                                 req.status === 'PROPOSED' ? 'PROPUESTA RECIBIDA' :
                                 req.status === 'REJECTED' ? 'RECHAZADO' : 'PENDIENTE'}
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
                                    className="w-full rounded-xl text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 h-10"
                                    onClick={() => {
                                        if (confirm("¿Estás seguro de rechazar esta solicitud? Se notificará al cliente.")) {
                                            handleStatusUpdate(req.id, 'REJECTED');
                                        }
                                    }}
                                    disabled={updating === req.id}
                                >
                                    {updating === req.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4 mr-2" />}
                                    Rechazar
                                </Button>
                                <Button 
                                    className="w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 h-10 font-semibold"
                                    onClick={() => {
                                        setSelectedRequest(req);
                                        setIsProposalDialogOpen(true);
                                    }}
                                    disabled={updating === req.id}
                                >
                                    {updating === req.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4 mr-2" />}
                                    Agendar Cita
                                </Button>
                            </div>
                        )}

                        {role === 'OWNER' && (req.status === 'PROPOSED' || req.status === 'SCHEDULED') && (
                            <div className="text-sm text-muted-foreground bg-secondary/10 p-2 rounded-lg mt-2">
                                {req.status === 'SCHEDULED' ? (
                                    <p className="text-green-600 font-medium">
                                        <Check className="inline h-4 w-4 mr-1" />
                                        Cita agendada para: {new Date(req.scheduledDate!).toLocaleString()}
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
                            <div className="mt-3 p-4 bg-blue-50/50 border border-blue-100 rounded-2xl animate-in slide-in-from-top-2">
                                <p className="text-sm font-semibold text-blue-800 mb-3 flex items-center gap-2">
                                    <Calendar className="h-4 w-4" />
                                    El profesional ha propuesto estas fechas:
                                </p>
                                <div className="grid gap-3">
                                    {JSON.parse(req.proposedDates).map((dateStr: string, idx: number) => {
                                        const date = new Date(dateStr);
                                        return (
                                            <div key={idx} className="flex flex-col sm:flex-row justify-between items-center bg-white p-3 rounded-xl border border-blue-100 shadow-sm gap-3">
                                                <div className="flex flex-col">
                                                    <span className="font-semibold text-foreground capitalize">
                                                        {date.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground font-medium">
                                                        {date.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                                <Button 
                                                    size="sm" 
                                                    className="w-full sm:w-auto rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-sm"
                                                    onClick={() => handleStatusUpdate(req.id, 'SCHEDULED', { scheduledDate: dateStr })}
                                                    disabled={updating === req.id}
                                                >
                                                    {updating === req.id ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <Check className="h-3.5 w-3.5 mr-1" />}
                                                    Confirmar
                                                </Button>
                                            </div>
                                        );
                                    })}
                                </div>
                                <p className="text-[10px] text-blue-600/80 mt-3 text-center">
                                    Al confirmar, se notificará al profesional y se agendará la cita.
                                </p>
                            </div>
                        )}

                        {role === 'USER' && req.status === 'SCHEDULED' && (
                            <div className="text-sm text-green-600 font-medium flex items-center gap-2 bg-green-50 p-2 rounded-lg mt-2">
                                <Check className="h-4 w-4" /> Cita confirmada para el {new Date(req.scheduledDate!).toLocaleString()}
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
                                Selecciona 1 o 2 opciones de fechas y horas disponibles para realizar el servicio.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-6 py-4">
                            {/* Option 1 */}
                            <div className="space-y-2">
                                <Label className="font-semibold ml-1">Opción 1</Label>
                                <div className="relative">
                                    <Input 
                                        type="datetime-local" 
                                        value={proposedDateOne}
                                        onChange={(e) => setProposedDateOne(e.target.value)}
                                        className="rounded-2xl h-12 pr-10 border-muted/60 shadow-sm focus:ring-primary/20"
                                    />
                                    {proposedDateOne && (
                                        <button 
                                            onClick={() => setProposedDateOne("")}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded-full hover:bg-muted transition-colors"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Option 2 */}
                            <div className="space-y-2">
                                <Label className="font-semibold ml-1">Opción 2 (Opcional)</Label>
                                <div className="relative">
                                    <Input 
                                        type="datetime-local" 
                                        value={proposedDateTwo}
                                        onChange={(e) => setProposedDateTwo(e.target.value)}
                                        className="rounded-2xl h-12 pr-10 border-muted/60 shadow-sm focus:ring-primary/20"
                                    />
                                    {proposedDateTwo && (
                                        <button 
                                            onClick={() => setProposedDateTwo("")}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded-full hover:bg-muted transition-colors"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                        <DialogFooter className="flex-col gap-2 sm:gap-0">
                            <Button 
                                onClick={handleSendProposal} 
                                disabled={!proposedDateOne || updating === selectedRequest?.id}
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
            </CardContent>
        </Card>
    );
}
