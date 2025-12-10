"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Check, X, Clock, User, Briefcase } from "lucide-react";

interface ServiceRequest {
    id: number;
    description: string;
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
    createdAt: string;
    oficio: { titulo: string };
    client: { name: string; email: string };
}

export function ServiceRequestsList({ role, oficioId }: { role: 'USER' | 'OWNER'; oficioId?: number }) {
    const [requests, setRequests] = useState<ServiceRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState<number | null>(null);

    const fetchRequests = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) return;

            const query = new URLSearchParams({ role: role.toLowerCase() });
            if (oficioId) query.append("oficioId", oficioId.toString());

            const res = await fetch(`/api/requests?${query.toString()}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (res.ok) {
                const data = await res.json();
                setRequests(data);
            }
        } catch (error) {
            console.error("Error fetching requests:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, [role, oficioId]);

    const handleStatusUpdate = async (id: number, status: 'ACCEPTED' | 'REJECTED') => {
        setUpdating(id);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`/api/requests/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ status })
            });

            if (res.ok) {
                setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
            }
        } catch (error) {
            console.error("Error updating status:", error);
        } finally {
            setUpdating(null);
        }
    };

    if (loading) {
        return <div className="py-8 text-center text-muted-foreground">Cargando solicitudes...</div>;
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
                                req.status === 'ACCEPTED' ? 'bg-green-100 text-green-700 border-green-200' :
                                req.status === 'REJECTED' ? 'bg-red-100 text-red-700 border-red-200' :
                                'bg-yellow-100 text-yellow-700 border-yellow-200'
                            }`}>
                                {req.status === 'ACCEPTED' ? 'ACEPTADO' :
                                 req.status === 'REJECTED' ? 'RECHAZADO' : 'PENDIENTE'}
                            </div>
                        </div>
                        
                        <p className="text-sm text-muted-foreground bg-muted/30 p-3 rounded-xl mb-3">
                            &quot;{req.description}&quot;
                        </p>

                        {role === 'OWNER' && req.status === 'PENDING' && (
                            <div className="flex gap-2 justify-end">
                                <Button 
                                    size="sm" 
                                    variant="outline" 
                                    className="rounded-full text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                                    onClick={() => handleStatusUpdate(req.id, 'REJECTED')}
                                    disabled={updating === req.id}
                                >
                                    {updating === req.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4 mr-1" />}
                                    Rechazar
                                </Button>
                                <Button 
                                    size="sm" 
                                    className="rounded-full bg-green-600 hover:bg-green-700 text-white"
                                    onClick={() => handleStatusUpdate(req.id, 'ACCEPTED')}
                                    disabled={updating === req.id}
                                >
                                    {updating === req.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4 mr-1" />}
                                    Aceptar
                                </Button>
                            </div>
                        )}
                        
                        {role === 'USER' && req.status === 'ACCEPTED' && (
                            <div className="text-sm text-green-600 font-medium flex items-center gap-2 bg-green-50 p-2 rounded-lg">
                                <Check className="h-4 w-4" /> El profesional ha aceptado tu solicitud. ¡Ponte en contacto!
                            </div>
                        )}
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}
