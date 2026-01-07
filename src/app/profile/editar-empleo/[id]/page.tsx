"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2, Clock, Calendar, DollarSign } from "lucide-react";

const DAYS_OF_WEEK = [
    "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"
];


// Field Definitions for Configuration
const APPLICATION_FIELDS = {
    personal: [
        { key: "apellidoPaterno", label: "Apellido Paterno" },
        { key: "apellidoMaterno", label: "Apellido Materno" },
        { key: "nombre", label: "Nombre(s)" },
        { key: "fechaNacimiento", label: "Fecha de Nacimiento" },
        { key: "lugarNacimiento", label: "Lugar de Nacimiento" },
        { key: "edad", label: "Edad" },
        { key: "sexo", label: "Sexo" },
        { key: "nacionalidad", label: "Nacionalidad" },
        { key: "estadoCivil", label: "Estado Civil" },
        { key: "estatura", label: "Estatura" },
        { key: "peso", label: "Peso" },
        { key: "viveCon", label: "Personas con quien vive" },
        { key: "domicilio", label: "Domicilio (Calle y No.)" },
        { key: "colonia", label: "Colonia" },
        { key: "municipio", label: "Municipio / Alcaldía" },
        { key: "cp", label: "Código Postal" },
        { key: "telefono", label: "Teléfono" },
        { key: "email", label: "Email" },
    ],
    documentacion: [
        { key: "curp", label: "CURP" },
        { key: "rfc", label: "RFC" },
        { key: "nss", label: "NSS (IMSS)" },
        { key: "afore", label: "AFORE" },
        { key: "licencia", label: "Licencia de Manejo" },
    ],
    salud: [
        { key: "estadoSalud", label: "Estado de Salud Actual" },
        { key: "enfermedadCronica", label: "Enfermedades Crónicas" },
        { key: "deporte", label: "Deporte" },
        { key: "pasatiempo", label: "Pasatiempos" },
        { key: "metaVida", label: "Meta en la Vida" },
    ],
    escolaridad: [
        { key: "ultimoGrado", label: "Información Escolar Completa" } 
    ],
    empleo: [
        { key: "experiencia", label: "Experiencia Laboral" }
    ],
    general: [
        { key: "ingresos", label: "Ingresos Deseados" },
        { key: "conyugeTrabaja", label: "¿Cónyuge Trabaja?" },
        { key: "casaPropia", label: "Casa Propia / Renta" },
        { key: "auto", label: "Automóvil Propio" },
        { key: "deudas", label: "Deudas actuales" },
    ]
};

export default function EditarEmpleoPage() {
  const router = useRouter();
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  
  const { data: session, status } = useSession();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Application Configuration State
  const [appConfig, setAppConfig] = useState<Record<string, Record<string, boolean>>>({
      personal: { nombre: true, telefono: true }, // Defaults
      documentacion: {},
      escolaridad: {},
      empleo: {}
  });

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
        return;
    }

    if (id) {
        const fetchJob = async () => {
            try {
                const res = await fetch(`/api/vacantes/${id}`);
                if (!res.ok) throw new Error("No se pudo cargar la información del empleo");
                const  data = await res.json();
                
                // Parse fields
                let days = [];
                try {
                    days = typeof data.diasLaborales === 'string' ? JSON.parse(data.diasLaborales) : data.diasLaborales;
                } catch (e) { console.error(e) }

                let config = {};
                try {
                    config = typeof data.applicationConfig === 'string' ? JSON.parse(data.applicationConfig) : data.applicationConfig;
                } catch (e) { console.error(e) }

                setFormData({
                    titulo: data.titulo || "",
                    descripcion: data.descripcion || "",
                    tipoHorario: data.tipoHorario || "Tiempo Completo",
                    rangoHoras: data.rangoHoras || "",
                    diasLaborales: Array.isArray(days) ? days : [],
                    sueldo: data.sueldo || ""
                });

                if (config && Object.keys(config).length > 0) {
                     setAppConfig(config as Record<string, Record<string, boolean>>);
                }

            } catch (err) {
                console.error(err);
                setError("Error al cargar datos");
            } finally {
                setIsLoading(false);
            }
        };
        fetchJob();
    }
  }, [status, session, router, id]);

  const handleDayToggle = (day: string) => {
    setFormData(prev => {
        const days = prev.diasLaborales.includes(day)
            ? prev.diasLaborales.filter(d => d !== day)
            : [...prev.diasLaborales, day];
        return { ...prev, diasLaborales: days };
    });
  };

  const toggleFieldConfig = (section: string, field: string) => {
      setAppConfig(prev => ({
          ...prev,
          [section]: {
              ...prev[section],
              [field]: !prev[section]?.[field]
          }
      }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch(`/api/vacantes/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
            ...formData,
            applicationConfig: appConfig
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Error al actualizar empleo");
      }

      // Success
      router.push("/empleos"); // Redirect to job board or profile? User came from Mis Empleos in empleos/page.
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
      return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;
  }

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
          <CardTitle className="text-2xl font-bold">Editar Oferta de Empleo</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-8">
            {error && (
              <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md">
                {error}
              </div>
            )}

            {/* JOB DETAILS SECTION */}
            <div className="space-y-6">
                <h3 className="text-lg font-semibold border-b pb-2">Detalles de la Vacante</h3>
                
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
                <div className="space-y-4">
                    <label className="text-sm font-medium flex items-center gap-2 text-gray-700">
                        <Clock className="h-4 w-4 text-primary" /> Horario
                    </label>
                    <div className="flex flex-wrap gap-3">
                        {["Tiempo Completo", "Medio Tiempo", "Rango de Horas"].map((tipo) => (
                            <button
                                type="button" 
                                key={tipo}
                                className={`px-3 py-2 rounded-full text-xs font-medium transition-all duration-200 border ${
                                    formData.tipoHorario === tipo 
                                    ? 'bg-primary text-primary-foreground border-primary shadow-md' 
                                    : 'bg-white text-gray-600 border-gray-200 hover:border-primary/50 hover:bg-gray-50'
                                }`}
                                onClick={() => setFormData({ ...formData, tipoHorario: tipo })}
                            >
                                {tipo}
                            </button>
                        ))}
                    </div>
                    
                    {formData.tipoHorario === "Rango de Horas" && (
                        <div className="mt-4 p-3 bg-secondary/10 rounded-xl border border-border/50 animate-in fade-in slide-in-from-top-2">
                            <div className="flex items-center gap-3 max-w-md">
                                <div className="flex items-center gap-2 flex-1">
                                    <label className="text-xs font-semibold text-muted-foreground whitespace-nowrap">DE:</label>
                                    <Input 
                                        type="time"
                                        className="bg-white h-9 text-sm"
                                        value={formData.rangoHoras.split(" - ")[0] || ""}
                                        onChange={(e) => {
                                            const start = e.target.value;
                                            const end = formData.rangoHoras.split(" - ")[1] || "";
                                            setFormData({ ...formData, rangoHoras: `${start} - ${end}` });
                                        }}
                                        required
                                    />
                                </div>
                                <div className="text-muted-foreground text-sm">-</div>
                                <div className="flex items-center gap-2 flex-1">
                                    <label className="text-xs font-semibold text-muted-foreground whitespace-nowrap">A:</label>
                                    <Input 
                                        type="time"
                                        className="bg-white h-9 text-sm"
                                        value={formData.rangoHoras.split(" - ")[1] || ""}
                                        onChange={(e) => {
                                            const start = formData.rangoHoras.split(" - ")[0] || "";
                                            const end = e.target.value;
                                            setFormData({ ...formData, rangoHoras: `${start} - ${end}` });
                                        }}
                                        required
                                    />
                                </div>
                            </div>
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
            </div>

            {/* APPLICATION CONFIGURATION SECTION */}
            <div className="space-y-6 pt-6 border-t">
                <h3 className="font-semibold text-muted-foreground uppercase text-sm border-b pb-2 mb-4">
                    SELECCIONA LOS CAMPOS QUE SERAN OBLIGATORIOS (*)
                </h3>

                <div className="grid gap-6 md:grid-cols-2">
                    {Object.entries(APPLICATION_FIELDS).map(([sectionKey, fields]) => (
                        <div key={sectionKey} className="space-y-3">
                            <h4 className="font-medium text-sm text-primary uppercase tracking-wide">
                                {sectionKey === 'personal' ? 'Datos Personales' : 
                                 sectionKey === 'documentacion' ? 'Documentación' :
                                 sectionKey === 'salud' ? 'Salud y Hábitos' :
                                 sectionKey === 'escolaridad' ? 'Escolaridad' :
                                 sectionKey === 'empleo' ? 'Experiencia Laboral' :
                                 sectionKey === 'general' ? 'Datos Económicos' : sectionKey}
                            </h4>
                            <div className="space-y-2 bg-secondary/10 p-4 rounded-xl">
                                {fields.map(field => (
                                    <div key={field.key} className="flex items-center justify-between">
                                        <span className="text-sm">{field.label}</span>
                                        <div 
                                            onClick={() => toggleFieldConfig(sectionKey, field.key)}
                                            className={`w-10 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${appConfig[sectionKey]?.[field.key] ? 'bg-primary justify-end' : 'bg-gray-300 justify-start'}`}
                                        >
                                            <div className="w-4 h-4 rounded-full bg-white shadow-sm" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <Button className="w-full mt-4" disabled={isSaving || formData.diasLaborales.length === 0}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando Cambios...
                </>
              ) : (
                "Guardar Cambios"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
