"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Image as ImageIcon, Loader2 } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import { AccountSelector } from "@/components/AccountSelector";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { toast } from "@/lib/toast";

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
    images: [] as string[],
    oficioId: "" 
  });
  const [userPlan, setUserPlan] = useState<string>("");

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
                // Check if user has permission to create posts
                if (data.user?.subscriptions) {
                    const activePlan = getUserActivePlan(data.user);
                    setUserPlan(activePlan); // Save plan for UI checks
                    const features = getSubscriptionFeatures(activePlan);
                    
                    if (!features.canCreatePosts) {
                        toast.error("Tu plan no permite crear publicaciones. Actualiza tu suscripción para acceder a esta función.");
                        router.push("/profile");
                        return;
                    }
                }

                if (data.oficios && data.oficios.length > 0) {
                    setOficios(data.oficios);
                    // Default to first NON-Mercadito profile if possible
                    const validProfile = data.oficios.find((o: any) => !o.categories.some((c: any) => ["mi-mercadito", "mercado"].includes(c.slug)));
                    
                    if (validProfile) {
                        setFormData(prev => ({ ...prev, oficioId: validProfile.id.toString() }));
                    } else {
                        // If only Mercadito profiles exist, select first one but UI will block
                        setFormData(prev => ({ ...prev, oficioId: data.oficios[0].id.toString() }));
                    }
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
  
  // Helper to check if blocked
  const isPostBlocked = () => {
      // If Professional Premium or Basic, NEVER block (they can post even if they have Mercadito category)
      if (userPlan === 'PROFESSIONAL_PREMIUM' || userPlan === 'PROFESSIONAL_BASIC') return false;

      // Otherwise, block if Mercadito category
      return oficios.find(o => o.id.toString() === formData.oficioId)?.categories?.some((c: any) => ["mi-mercadito", "mercado"].includes(c.slug));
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
                <AccountSelector 
                    accounts={oficios}
                    selectedId={formData.oficioId}
                    onSelect={(id) => setFormData({ ...formData, oficioId: id })}
                    isMercadoMode={false}
                />
            )}
            
            {/* Warning for Mercado Profiles */}
            {isPostBlocked() && (
                <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-3 rounded-lg text-sm mt-3">
                    ⚠️ <strong>Acción no permitida:</strong> Este perfil es de tipo "Mi Mercadito" y solo puede publicar en la sección de Mercado. Por favor selecciona otro perfil para publicar en el inicio.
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
                Imágenes de la Publicación (Opcional)
              </label>
              
              <div className="w-full max-w-md mx-auto">
                <ImageUpload 
                    value={formData.images}
                    onChange={(urls) => setFormData({ ...formData, images: Array.isArray(urls) ? urls : [urls] })}
                    onRemove={(url) => setFormData({ ...formData, images: formData.images.filter(u => u !== url) })}
                    maxFiles={10}
                    className="w-full aspect-video h-auto rounded-xl border-2 border-dashed border-muted-foreground/25"
                    onUploadStart={() => setIsImageUploading(true)}
                    onUploadEnd={() => setIsImageUploading(false)}
                />
              </div>

              <p className="text-sm text-muted-foreground text-center">
                Sube hasta 10 imágenes para tu anuncio.
              </p>
            </div>

            <Button 
                className="w-full" 
                disabled={isLoading || isImageUploading || isPostBlocked()}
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
