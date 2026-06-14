"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Briefcase, Building2, Calendar, MapPin, Loader2 } from "lucide-react";

interface Application {
    id: number;
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
    createdAt: string;
    vacante: {
        titulo: string;
        oficio: {
            titulo: string;
            logo: string | null;
            localidad: string | null;
            estado: string | null;
        };
    };
}

export function UserApplicationsList() {
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchApplications = async () => {
            try {
                const res = await fetch("/api/applications");
                if (res.ok) {
                    const data = await res.json();
                    setApplications(data);
                }
            } catch (error) {
                console.error("Error fetching applications:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchApplications();
    }, []);

    if (loading) {
        return <div className="py-8 text-center text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>;
    }

    if (applications.length === 0) {
        return (
            <Card className="rounded-3xl border-muted/60 shadow-sm bg-secondary/5">
                <CardContent className="p-8 text-center text-muted-foreground">
                    <Briefcase className="h-10 w-10 mx-auto mb-3 opacity-20" />
                    <p>No te has postulado a ningún empleo aún.</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="rounded-3xl border-muted/60 shadow-sm">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Briefcase className="h-5 w-5" /> Mis Postulaciones
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {applications.map((app) => (
                    <div key={app.id} className="p-5 rounded-2xl border bg-card hover:shadow-md transition-all duration-300 group">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
                            <div className="space-y-2">
                                <div>
                                    <h4 className="font-bold text-lg leading-tight group-hover:text-primary transition-colors">{app.vacante.titulo}</h4>
                                    <div className="flex items-center gap-2 text-sm font-medium text-foreground/80 mt-1">
                                        <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                                        <span>{app.vacante.oficio.titulo}</span>
                                    </div>
                                </div>
                                
                                <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
                                    {(app.vacante.oficio.localidad || app.vacante.oficio.estado) && (
                                        <div className="flex items-center gap-1.5">
                                            <MapPin className="h-3 w-3" />
                                            <span>{[app.vacante.oficio.localidad, app.vacante.oficio.estado].filter(Boolean).join(', ')}</span>
                                        </div>
                                    )}
                                    <div className="flex items-center gap-1.5">
                                        <Calendar className="h-3 w-3" />
                                        <span>Postulado el {new Date(app.createdAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            </div>
                            
                            <Badge variant={
                                app.status === 'ACCEPTED' ? 'default' : 
                                app.status === 'REJECTED' ? 'destructive' : 'secondary'
                            } className={`px-3 py-1 text-xs font-semibold rounded-full uppercase tracking-wider shrink-0 w-fit ${
                                app.status === 'ACCEPTED' ? 'bg-green-100 text-green-700 hover:bg-green-200 border-green-200' : 
                                app.status === 'REJECTED' ? 'bg-red-100 text-red-700 hover:bg-red-200 border-red-200' : 
                                'bg-yellow-50 text-yellow-700 hover:bg-yellow-100 border-yellow-200'
                            }`}>
                                {app.status === 'ACCEPTED' ? 'Aceptada' : 
                                 app.status === 'REJECTED' ? 'No Seleccionada' : 'En Revisión'}
                            </Badge>
                        </div>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}
