"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Briefcase, MapPin, Calendar } from "lucide-react";
import Link from "next/link";
import { optimizeImage } from "@/lib/utils";

interface Application {
  id: number;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: string;
  vacante: {
    titulo: string;
    oficio: {
      titulo: string;
      logo: string | null;
      localidad: string | null;
      estado: string | null;
      ownerId: number;
    };
  };
}

export default function MisPostulacionesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
        router.push("/login");
        return;
    }
    if (status === "loading") return;

    const fetchApplications = async () => {
      try {
        const res = await fetch("/api/applications");
        if (res.ok) {
          const data = await res.json();
          setApplications(data);
        } else if (res.status === 401) {
            router.push("/login");
        }
      } catch (error) {
        console.error("Error fetching applications", error);
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, [status, router]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACCEPTED":
        return <Badge className="bg-green-500 hover:bg-green-600">Aceptado</Badge>;
      case "REJECTED":
        return <Badge variant="destructive">Rechazado</Badge>;
      default:
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">Pendiente</Badge>;
    }
  };

  return (
    <div className="container mx-auto py-10 px-4 max-w-4xl min-h-screen">
      <h1 className="text-3xl font-bold mb-8">Mis Postulaciones</h1>

      {loading ? (
        <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : applications.length === 0 ? (
        <div className="text-center py-16 bg-secondary/10 rounded-3xl border border-dashed">
            <Briefcase className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-medium mb-2">No tienes postulaciones activas</h3>
            <p className="text-muted-foreground mb-6">Explora la bolsa de trabajo y encuentra tu próxima oportunidad.</p>
            <Button asChild className="rounded-full">
                <Link href="/empleos">Ver Empleos</Link>
            </Button>
        </div>
      ) : (
        <div className="space-y-4">
            {applications.map((app) => (
                <Card key={app.id} className="overflow-hidden hover:shadow-md transition-all">
                    <CardContent className="p-6">
                        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
                            {/* Logo */}
                            <div className="h-16 w-16 rounded-xl bg-secondary/20 flex items-center justify-center shrink-0 overflow-hidden border">
                                {app.vacante.oficio.logo ? (
                                    <img src={optimizeImage(app.vacante.oficio.logo, 100)} alt="Logo" className="h-full w-full object-cover" />
                                ) : (
                                    <Briefcase className="h-8 w-8 text-muted-foreground" />
                                )}
                            </div>

                            {/* Info */}
                            <div className="flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                    <h3 className="font-bold text-lg">{app.vacante.titulo}</h3>
                                    {getStatusBadge(app.status)}
                                </div>
                                <p className="text-muted-foreground font-medium">{app.vacante.oficio.titulo}</p>
                                <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
                                    <span className="flex items-center gap-1">
                                        <MapPin className="h-3.5 w-3.5" />
                                        {[app.vacante.oficio.localidad, app.vacante.oficio.estado].filter(Boolean).join(', ') || "Sin ubicación registrada"}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Calendar className="h-3.5 w-3.5" /> {new Date(app.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto mt-4 md:mt-0">
                                <Button variant="outline" className="w-full sm:w-auto rounded-full" asChild>
                                    <Link href={`/profile/${app.vacante.oficio.ownerId}`}>
                                        Ver Perfil
                                    </Link>
                                </Button>

                                {app.status === "ACCEPTED" && (
                                    <Button className="w-full sm:w-auto rounded-full bg-green-600 hover:bg-green-700">
                                        Contactar
                                    </Button>
                                )}
                                {app.status === "PENDING" && (
                                    <Button variant="outline" className="w-full sm:w-auto rounded-full bg-yellow-50 text-yellow-600 border-yellow-200" disabled>
                                        Esperando respuesta
                                    </Button>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
      )}
    </div>
  );
}
