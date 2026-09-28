"use client";

import { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Briefcase, Calendar, DollarSign, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

interface SavedJobCardProps {
    vacante: any; // Using any for simplicity as it includes relations
    savedId: number;
}

export function SavedJobCard({ vacante, savedId }: SavedJobCardProps) {
    const [loading, setLoading] = useState(false);
    const busyRef = useRef(false);
    const router = useRouter();

    const handleUnsave = async () => {
        if (loading || busyRef.current) return;
        busyRef.current = true;
        setLoading(true);
        try {
            const res = await fetch("/api/jobs/save", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ vacanteId: vacante.id }), // API toggles, so calling it again unsaves
            });
            if (res.status === 401) {
                window.location.href = loginWithCallback();
                return;
            }
            if (res.ok) {
                router.refresh();
            } else {
                const data = await res.json().catch(() => ({}));
                toast.error(typeof data.error === "string" ? data.error : "No se pudo quitar el empleo guardado.");
            }
        } catch (error) {
            console.error("Error unsaving:", error);
            toast.error("No se pudo quitar el empleo guardado.");
        } finally {
            busyRef.current = false;
            setLoading(false);
        }
    };

    return (
        <Card className="overflow-hidden border-l-4 border-l-primary shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-5">
                <div className="flex flex-col gap-3">
                    <div className="flex justify-between items-start">
                        <div>
                            <h4 className="font-bold text-lg text-primary">{vacante.titulo}</h4>
                            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                <span className="font-semibold text-foreground/80">{vacante.oficio?.titulo}</span> • 
                                <span className="flex items-center gap-1 ml-1"><Calendar className="h-3 w-3" /> {new Date(vacante.creadoEn).toLocaleDateString()}</span>
                            </p>
                        </div>
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-red-400 hover:text-red-600 hover:bg-red-50"
                            onClick={handleUnsave}
                            disabled={loading}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>

                    <p className="text-sm text-muted-foreground line-clamp-2">
                        {vacante.descripcion}
                    </p>

                    {vacante.sueldo && (
                        <div className="flex items-center gap-1 text-sm font-medium text-green-600 bg-green-50 w-fit px-2 py-1 rounded">
                            <DollarSign className="h-4 w-4" /> {vacante.sueldo}
                        </div>
                    )}

                    <div className="pt-2">
                        <Button variant="outline" className="w-full h-8 text-sm" onClick={() => window.location.href = `/empleos?q=${encodeURIComponent(vacante.titulo)}`}>
                            Ver Vacante
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
