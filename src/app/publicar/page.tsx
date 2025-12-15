"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Image as ImageIcon, Loader2 } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";

export default function PublicarPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [isImageUploading, setIsImageUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [oficios, setOficios] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    content: "",
    imageUrl: "",
    oficioId: "" 
  });

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const role = (session?.user as any)?.role;

    if (role !== "OWNER") {
        router.push("/");
    }

    // Fetch user profiles
    if (status === "authenticated") {
        fetch("/api/users/me")
            .then(res => res.json())
            .then(data => {
                if (data.oficios && data.oficios.length > 0) {
                    setOficios(data.oficios);
                    // Default to first profile if not set
                    setFormData(prev => ({ ...prev, oficioId: data.oficios[0].id.toString() }));
                }
            })
            .catch(err => console.error("Error fetching profiles:", err));
    }

  }, [status, session, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isImageUploading) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
            ...formData,
            oficioId: formData.oficioId ? parseInt(formData.oficioId) : undefined
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Error al publicar");
      }

      // Success
      router.push("/");
      router.refresh(); // Refresh to show new post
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
          <CardTitle className="text-2xl font-bold">Crear Nueva Publicación</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md">
                {error}
              </div>
            )}

            {/* Profile Selection */}
            {oficios.length > 0 && (
                <div className="space-y-2">
                    <label className="text-sm font-medium">Publicar como:</label>
                    <div className="flex flex-wrap gap-2">
                        {oficios.map((oficio) => (
                            <div 
                                key={oficio.id}
                                onClick={() => setFormData({ ...formData, oficioId: oficio.id.toString() })}
                                className={`cursor-pointer border rounded-lg p-2 px-3 flex items-center gap-2 transition-all ${formData.oficioId === oficio.id.toString() ? 'bg-primary text-primary-foreground border-primary' : 'bg-background hover:bg-secondary/50'}`}
                            >
                                {oficio.logo ? (
                                    <img src={oficio.logo} className="w-5 h-5 rounded-full object-cover" alt="" />
                                ) : (
                                    <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-[10px]">
                                        {oficio.titulo.charAt(0)}
                                    </div>
                                )}
                                <span className="text-sm font-medium">{oficio.titulo}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            
            {/* Warning for Mercado Profiles */}
            {oficios.find(o => o.id.toString() === formData.oficioId)?.categories?.some((c: any) => c.slug === 'mercado') && (
                <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-3 rounded-lg text-sm">
                    ⚠️ <strong>Acción no permitida:</strong> Este perfil es de "Compra / Venta en general" y solo puede publicar en la sección de Mercado. Por favor selecciona otro perfil para publicar en el inicio.
                </div>
            )}

            <div className="space-y-2">
              <label htmlFor="content" className="text-sm font-medium">
                Descripción de la Publicación
              </label>
              <textarea
                id="content"
                className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Describe tu trabajo, oferta o servicio..."
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                required
              />
            </div>

            <div className="space-y-4 flex flex-col items-center">
              <label className="text-xl font-bold text-center w-full">
                Imagen de la Publicación (Opcional)
              </label>
              
              <div className="w-full max-w-md mx-auto">
                <ImageUpload 
                    value={formData.imageUrl ? [formData.imageUrl] : []}
                    onChange={(urls) => setFormData({ ...formData, imageUrl: urls[0] || "" })}
                    onRemove={() => setFormData({ ...formData, imageUrl: "" })}
                    maxFiles={1}
                    className="w-full aspect-video h-auto rounded-xl border-2 border-dashed border-muted-foreground/25"
                    onUploadStart={() => setIsImageUploading(true)}
                    onUploadEnd={() => setIsImageUploading(false)}
                />
              </div>

              <p className="text-sm text-muted-foreground text-center">
                Sube una imagen para hacer un anuncio.
              </p>
            </div>

            <Button 
                className="w-full" 
                disabled={isLoading || isImageUploading || oficios.find(o => o.id.toString() === formData.oficioId)?.categories?.some((c: any) => c.slug === 'mercado')}
            >
              {isLoading || isImageUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isImageUploading ? "Subiendo imagen..." : "Publicando..."}
                </>
              ) : (
                "Publicar Ahora"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
