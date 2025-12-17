"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Upload, Loader2, CheckCircle } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";

interface ApplicationModalProps {
  vacanteId: number;
  vacanteTitulo: string;
  trigger?: React.ReactNode;
}

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export function ApplicationModal({ vacanteId, vacanteTitulo, trigger }: ApplicationModalProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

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

  const handleSubmit = async (type: "DIGITAL" | "UPLOAD") => {
    setError("");
    setLoading(true);

    try {
      if (status === "unauthenticated") {
        router.push("/login");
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

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al enviar solicitud");
      }

      setSuccess(true);
      setTimeout(() => {
        setOpen(false);
        setSuccess(false);
        setFileUrl("");
        setFormData({ fullName: "", email: "", phone: "", address: "", experience: "", education: "", skills: "" });
      }, 2000);

    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="fullName">Nombre Completo *</Label>
                    <Input id="fullName" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="phone">Teléfono *</Label>
                    <Input id="phone" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="address">Dirección</Label>
                    <Input id="address" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="experience">Experiencia Laboral</Label>
                <Textarea 
                    id="experience" 
                    placeholder="Describe tus trabajos anteriores..." 
                    value={formData.experience} 
                    onChange={e => setFormData({...formData, experience: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="education">Educación / Estudios</Label>
                <Input id="education" value={formData.education} onChange={e => setFormData({...formData, education: e.target.value})} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="skills">Habilidades / Herramientas</Label>
                <Input id="skills" placeholder="Ej. Manejo de taladro, Excel, Inglés..." value={formData.skills} onChange={e => setFormData({...formData, skills: e.target.value})} />
              </div>

              <Button onClick={() => handleSubmit("DIGITAL")} className="w-full mt-4" disabled={loading}>
                {loading ? <Loader2 className="animate-spin mr-2" /> : <FileText className="mr-2 h-4 w-4" />}
                Enviar Solicitud Digital
              </Button>
            </TabsContent>

            <TabsContent value="upload" className="space-y-6 py-4">
              <div className="text-center space-y-2">
                <div className="bg-secondary/20 p-6 rounded-xl border-2 border-dashed border-border/60">
                    <h4 className="font-medium mb-2">Sube tu Solicitud Escaneada</h4>
                    <p className="text-sm text-muted-foreground mb-4">
                        Si ya llenaste una solicitud de empleo en papel, tómale una foto o escanéala y súbela aquí.
                    </p>
                    <div className="max-w-xs mx-auto">
                        <ImageUpload 
                            value={fileUrl ? [fileUrl] : []} 
                            onChange={(url) => setFileUrl(Array.isArray(url) ? url[0] : url)}
                            onRemove={() => setFileUrl("")}
                            maxFiles={1}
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
