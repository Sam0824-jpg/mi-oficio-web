"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Check, Clock } from "lucide-react";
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
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ServiceRequestCard } from "@/components/requests/ServiceRequestCard";
import { ProposalDialog } from "@/components/requests/ProposalDialog";
import type { RequestRole, ServiceRequest } from "@/components/requests/types";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

export function ServiceRequestsList({ role, oficioId }: { role: RequestRole; oficioId?: number }) {
    const [requests, setRequests] = useState<ServiceRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState<number | null>(null);
    const [deleting, setDeleting] = useState<number | null>(null);
    const updateBusyRef = useRef(false);
    const deleteBusyRef = useRef(false);

    const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
    const [proposedDates, setProposedDates] = useState<string[]>([""]);
    const [isProposalDialogOpen, setIsProposalDialogOpen] = useState(false);

    const [error, setError] = useState("");

    const [isSuccessDialogOpen, setIsSuccessDialogOpen] = useState(false);
    const [successDate, setSuccessDate] = useState<string | null>(null);

    const handleInitialConfirm = async (requestId: number, dateStr: string) => {
         const ok = await handleStatusUpdate(requestId, 'SCHEDULED', {
            scheduledDate: dateStr
        });
        if (!ok) return;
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

            if (res.status === 401) {
                window.location.href = loginWithCallback();
                return;
            }
            if (res.ok) {
                const data = await res.json();
                setRequests(data);
            } else {
                const err = await res.json().catch(() => ({}));
                setError(typeof err.error === "string" ? err.error : "Error al cargar solicitudes");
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

    const handleStatusUpdate = async (id: number, status: string, extraData?: Record<string, unknown>) => {
        if (updating !== null || updateBusyRef.current) return false;
        updateBusyRef.current = true;
        setUpdating(id);
        try {
            const res = await fetch(`/api/requests/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status, ...extraData })
            });

            if (res.status === 401) {
                window.location.href = loginWithCallback();
                return false;
            }
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                toast.error(typeof data.error === "string" ? data.error : "No se pudo actualizar la solicitud.");
                return false;
            }

            if (status === 'REJECTED') {
               setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
            } else {
                setRequests(prev => prev.map(r => r.id === id ? { ...r, status, ...extraData } : r));
            }

            if (status === 'PROPOSED') setIsProposalDialogOpen(false);
            return true;
        } catch (error) {
            console.error("Error updating status:", error);
            toast.error("No se pudo actualizar la solicitud.");
            return false;
        } finally {
            updateBusyRef.current = false;
            setUpdating(null);
        }
    };

    const [requestToDelete, setRequestToDelete] = useState<number | null>(null);
    const [rejectTarget, setRejectTarget] = useState<{ id: number; kind: "request" | "proposal" } | null>(null);

    const confirmDelete = async () => {
        if (!requestToDelete || deleting !== null || deleteBusyRef.current) return;
        deleteBusyRef.current = true;
        setDeleting(requestToDelete);
        try {
            const res = await fetch(`/api/requests/${requestToDelete}`, {
                method: 'DELETE'
            });

            if (res.status === 401) {
                window.location.href = loginWithCallback();
                return;
            }
            if (res.ok) {
                setRequests(prev => prev.filter(r => r.id !== requestToDelete));
            } else {
                const data = await res.json().catch(() => ({}));
                toast.error(typeof data.error === "string" ? data.error : "No se pudo eliminar la solicitud.");
            }
        } catch (error) {
            console.error("Error deleting request:", error);
            toast.error("No se pudo eliminar la solicitud.");
        } finally {
            deleteBusyRef.current = false;
            setDeleting(null);
            setRequestToDelete(null);
        }
    };

    const handleSendProposal = async () => {
        const validDates = proposedDates.filter(d => d.trim() !== "");
        if (!selectedRequest || validDates.length === 0) return;
        if (updating !== null) return;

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
                    <ServiceRequestCard
                        key={req.id}
                        req={req}
                        role={role}
                        updating={updating === req.id}
                        deleting={deleting === req.id}
                        onDelete={() => setRequestToDelete(req.id)}
                        onReject={(kind) => setRejectTarget({ id: req.id, kind })}
                        onPropose={() => {
                            setSelectedRequest(req);
                            setIsProposalDialogOpen(true);
                        }}
                        onConfirmDate={(dateStr) => handleInitialConfirm(req.id, dateStr)}
                    />
                ))}

                <ProposalDialog
                    open={isProposalDialogOpen}
                    onOpenChange={setIsProposalDialogOpen}
                    proposedDates={proposedDates}
                    setProposedDates={setProposedDates}
                    onSend={handleSendProposal}
                    sending={updating === selectedRequest?.id}
                />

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
