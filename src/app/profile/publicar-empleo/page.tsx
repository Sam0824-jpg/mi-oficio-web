"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2, Clock, Calendar, DollarSign } from "lucide-react";

const DAYS_OF_WEEK = [
    "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"
];

export default function PublicarEmpleoPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    titulo: "",
    descripcion: "",
    tipoHorario: "Tiempo Completo",
    rangoHoras: "",
    diasLaborales: [] as string[],
    sueldo: ""
  });

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
        router.push("/login");
        return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (session?.user && (session.user as any).role !== "OWNER") {
        router.push("/");
    }
  }, [status, session, router]);

  const handleDayToggle = (day: string) => {
    setFormData(prev => {
        const days = prev.diasLaborales.includes(day)
            ? prev.diasLaborales.filter(d => d !== day)
            : [...prev.diasLaborales, day];
        return { ...prev, diasLaborales: days };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/vacantes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Error al publicar empleo");
      }

      // Success
      router.push("/profile");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container max-w-2xl mx-auto py-10 px-4">
      <Button 
        variant="ghost" 
        className="mb-6 pl-0 hover:pl-2 transition-all" 
        onClick={() => router.back()}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Volver
      </Button>

      <Card className="border-border/60 shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Publicar Oferta de Empleo</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md">
                {error}
              </div>
            )}

            {/* 1. Lo que se busca (Título) */}
            <div className="space-y-2">
              <label htmlFor="titulo" className="text-sm font-medium">
                Puesto Solicitado (Lo que buscas)
              </label>
              <Input
                id="titulo"
                placeholder="Ej. Ayudante de Carpintería"
                value={formData.titulo}
                onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                required
              />
            </div>

            {/* 2. Descripción Breve */}
            <div className="space-y-2">
              <label htmlFor="descripcion" className="text-sm font-medium">
                Descripción Breve
              </label>
              <textarea
                id="descripcion"
                className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Describe las responsabilidades y requisitos..."
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                required
              />
            </div>

            {/* 3. Horario */}
            <div className="space-y-3">
                <label className="text-sm font-medium flex items-center gap-2">
                    <Clock className="h-4 w-4" /> Horario
                </label>
                <div className="grid grid-cols-2 gap-2">
                    {["Tiempo Completo", "Medio Tiempo", "Rango de Horas", "A Tratar"].map((tipo) => (
                        <div 
                            key={tipo}
                            className={`border rounded-lg p-3 cursor-pointer text-sm text-center transition-colors ${formData.tipoHorario === tipo ? 'bg-primary/10 border-primary text-primary font-medium' : 'hover:bg-accent/5'}`}
                            onClick={() => setFormData({ ...formData, tipoHorario: tipo })}
                        >
                            {tipo}
                        </div>
                    ))}
                </div>
                
                {formData.tipoHorario === "Rango de Horas" && (
                    <div className="mt-2 animate-in fade-in slide-in-from-top-2">
                        <Input 
                            placeholder="Ej. 9:00 AM - 3:00 PM"
                            value={formData.rangoHoras}
                            onChange={(e) => setFormData({ ...formData, rangoHoras: e.target.value })}
                            required
                        />
                    </div>
                )}
            </div>

            {/* 4. Días Laborales */}
            <div className="space-y-3">
                <label className="text-sm font-medium flex items-center gap-2">
                    <Calendar className="h-4 w-4" /> Días Laborales
                </label>
                <div className="flex flex-wrap gap-2">
                    {DAYS_OF_WEEK.map((day) => (
                        <div 
                            key={day}
                            className={`border rounded-full px-4 py-2 cursor-pointer text-sm transition-colors ${formData.diasLaborales.includes(day) ? 'bg-primary text-primary-foreground border-primary' : 'hover:bg-accent/5'}`}
                            onClick={() => handleDayToggle(day)}
                        >
                            {day}
                        </div>
                    ))}
                </div>
                {formData.diasLaborales.length === 0 && (
                    <p className="text-xs text-red-500">Selecciona al menos un día.</p>
                )}
            </div>

            {/* 5. Sueldo (Opcional) */}
            <div className="space-y-2">
              <label htmlFor="sueldo" className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="h-4 w-4" /> Sueldo (Opcional)
              </label>
              <Input
                id="sueldo"
                placeholder="Ej. $1,200 - $1,500 / sem o 'Pendiente'"
                value={formData.sueldo}
                onChange={(e) => setFormData({ ...formData, sueldo: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">Si lo dejas vacío, aparecerá como &quot;Pendiente&quot;.</p>
            </div>

            <Button className="w-full mt-4" disabled={isLoading || formData.diasLaborales.length === 0}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Publicando...
                </>
              ) : (
                "Publicar Empleo"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
