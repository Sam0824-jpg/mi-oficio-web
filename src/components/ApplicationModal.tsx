"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Upload, Loader2, CheckCircle } from "lucide-react";
import FileUpload from "@/components/FileUpload";
import { DigitalApplicationForm } from "@/components/DigitalApplicationForm";

interface ApplicationModalProps {
  vacanteId: number;
  vacanteTitulo: string;
  trigger?: React.ReactNode;
  vacanteConfig?: Record<string, Record<string, boolean>> | null;
  onApplied?: () => void;
}

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

export function ApplicationModal({ vacanteId, vacanteTitulo, trigger, vacanteConfig, onApplied }: ApplicationModalProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const busyRef = useRef(false);

  // Digital Form State
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    experience: "",
    education: "",
    skills: ""
  });

  // Upload State
  const [fileUrl, setFileUrl] = useState("");

  const showAppliedSuccess = () => {
    setSuccess(true);
    window.setTimeout(() => {
      setOpen(false);
      setSuccess(false);
      setFileUrl("");
      setFormData({ fullName: "", email: "", phone: "", address: "", experience: "", education: "", skills: "" });
      onApplied?.();
    }, 2000);
  };

  const handleSubmit = async (type: "DIGITAL" | "UPLOAD") => {
    if (loading || busyRef.current) return;
    busyRef.current = true;
    setError("");
    setLoading(true);

    try {
      if (status === "unauthenticated") {
        router.push(loginWithCallback());
        return;
      }

      if (type === "UPLOAD" && !fileUrl) {
        throw new Error("Debes subir un archivo (imagen de tu solicitud).");
      }
      if (type === "DIGITAL" && (!formData.fullName || !formData.phone)) {
        throw new Error("Nombre y teléfono son obligatorios.");
      }

      const res = await fetch("/api/applications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
            vacanteId,
            type,
            digitalData: type === "DIGITAL" ? formData : null,
            fileUrl: type === "UPLOAD" ? fileUrl : null
        })
      });

      if (res.status === 401) {
        router.push(loginWithCallback());
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "Error al enviar solicitud");
      }

      showAppliedSuccess();

    } catch (err) {
      const message = err instanceof Error ? err.message : "Error desconocido";
      setError(message);
      toast.error(message);
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  };

  const handleDigitalSubmit = async (data: any, cvUrl: string | null) => {
    if (loading || busyRef.current) return;
    busyRef.current = true;
    setError("");
    setLoading(true);

    try {
        if (status === "unauthenticated") {
            router.push(loginWithCallback());
            return;
        }

        const res = await fetch("/api/applications", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                vacanteId,
                type: "DIGITAL",
                digitalData: data,
                fileUrl: cvUrl
            })
        });

        if (res.status === 401) {
            router.push(loginWithCallback());
            return;
        }

        const resData = await res.json();

        if (!res.ok) {
            throw new Error(typeof resData.error === "string" ? resData.error : "Error al enviar solicitud");
        }

        showAppliedSuccess();

    } catch (err) {
        const message = err instanceof Error ? err.message : "Error desconocido";
        setError(message);
        toast.error(message);
    } finally {
        busyRef.current = false;
        setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button className="w-full rounded-full">Postularme</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Postulación para: {vacanteTitulo}</DialogTitle>
          <DialogDescription>
            Elige cómo quieres enviar tu solicitud de empleo.
          </DialogDescription>
        </DialogHeader>

        {status === "loading" ? (
             <div className="flex justify-center py-8">
                 <Loader2 className="h-8 w-8 animate-spin text-primary" />
             </div>
        ) : success ? (
          <div className="flex flex-col items-center justify-center py-10 text-green-600">
            <CheckCircle className="h-16 w-16 mb-4" />
            <h3 className="text-xl font-bold">¡Solicitud Enviada!</h3>
            <p className="text-sm text-muted-foreground mt-2">El empleador revisará tu perfil pronto.</p>
          </div>
        ) : (
          <Tabs defaultValue="digital" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="digital">Formulario Digital</TabsTrigger>
              <TabsTrigger value="upload">Subir Solicitud</TabsTrigger>
            </TabsList>

            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm mb-4">
                    {error}
                </div>
            )}

            <TabsContent value="digital" className="space-y-4">
               <div className="max-h-[60vh] overflow-y-auto pr-2">
                   <DigitalApplicationForm 
                        isLoading={loading}
                        config={vacanteConfig}
                        onSubmit={(data, cvUrl) => {
                            // Basic Validation based on Config
                            // Note: Additional fine-grained validation can be done inside DigitalApplicationForm before calling onSubmit,
                            // or here. If DigitalApplicationForm handles invalid state, we mostly rely on it.
                            // But here we had a hardcoded check for nombre/telefono. We should probably relax it if config says otherwise, or keep it as absolute minimum.
                            // Let's assume DigitalApplicationForm will handle visual validation, but we check here too?
                            // Better: DigitalApplicationForm should probably prevent calling onSubmit if invalid.
                            // However, since we are here:
                            const personal = data.personal || {};
                            if (!personal.nombre || !personal.telefono) {
                                // Keep this as base fallback, or check if config specifically requires them.
                                // Actually, let's trust that the user filled what was marked. 
                                // But generally name/contact are essential.
                                if (!personal.nombre && (!vacanteConfig || vacanteConfig.personal?.nombre)) {
                                     setError("Nombre es obligatorio");
                                     return;
                                }
                                if (!personal.telefono && (!vacanteConfig || vacanteConfig.personal?.telefono)) {
                                     setError("Teléfono es obligatorio");
                                     return;
                                }
                            }
                            
                            // Check other configured mandatory fields? 
                            // Creating a generic validator here might be redundant if we do it in the Form. 
                            // Let's stick to base + config checks.
                            
                            handleDigitalSubmit(data, cvUrl);
                        }}
                   />
               </div>
            </TabsContent>

            <TabsContent value="upload" className="space-y-6 py-4">
              <div className="text-center space-y-2">
                <div className="bg-secondary/20 p-6 rounded-xl border-2 border-dashed border-border/60">
                    <h4 className="font-medium mb-2">Sube tu CV o Solicitud</h4>
                    <p className="text-sm text-muted-foreground mb-4">
                        Adjunta tu Currículum Vitae (CV) o una foto/escaneo de tu solicitud de empleo elaborada.
                    </p>
                    <div className="max-w-xs mx-auto">
                        <FileUpload 
                            value={fileUrl} 
                            onChange={setFileUrl} 
                            onRemove={() => setFileUrl("")}
                            accept=".pdf,.jpg,.jpeg,.png"
                            label="Subir Imagen o Archivo"
                        />
                    </div>
                </div>
              </div>

              <Button onClick={() => handleSubmit("UPLOAD")} className="w-full" disabled={loading || !fileUrl}>
                {loading ? <Loader2 className="animate-spin mr-2" /> : <Upload className="mr-2 h-4 w-4" />}
                Enviar Archivo
              </Button>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
