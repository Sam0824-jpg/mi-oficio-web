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
            direccionText: string | null;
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
                    <div key={app.id} className="p-4 rounded-2xl border bg-card hover:bg-accent/5 transition-colors">
                        <div className="flex justify-between items-start gap-4">
                            <div className="space-y-1">
                                <h4 className="font-semibold text-lg">{app.vacante.titulo}</h4>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <Building2 className="h-3 w-3" />
                                    <span>{app.vacante.oficio.titulo}</span>
                                </div>
                                {app.vacante.oficio.direccionText && (
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <MapPin className="h-3 w-3" />
                                        <span>{app.vacante.oficio.direccionText}</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
                                    <Calendar className="h-3 w-3" />
                                    <span>Postulado el {new Date(app.createdAt).toLocaleDateString()}</span>
                                </div>
                            </div>
                            
                            <Badge variant={
                                app.status === 'ACCEPTED' ? 'default' : 
                                app.status === 'REJECTED' ? 'destructive' : 'secondary'
                            } className={
                                app.status === 'ACCEPTED' ? 'bg-green-100 text-green-700 hover:bg-green-200' : 
                                app.status === 'REJECTED' ? 'bg-red-100 text-red-700 hover:bg-red-200' : 
                                'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                            }>
                                {app.status === 'ACCEPTED' ? 'Seleccionado' : 
                                 app.status === 'REJECTED' ? 'No seleccionado' : 'En revisión'}
                            </Badge>
                        </div>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}
