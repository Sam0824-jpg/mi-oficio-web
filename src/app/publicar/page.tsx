"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { usePublicar } from "@/hooks/usePublicar";
import { PublicarForm } from "@/components/publicar/PublicarForm";

export default function PublicarPage() {
  const router = useRouter();
  const {
    formData,
    setFormData,
    oficios,
    error,
    isLoading,
    isImageUploading,
    setIsImageUploading,
    isPostBlocked,
    handleSubmit,
  } = usePublicar();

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
            <PublicarForm
              oficios={oficios}
              oficioId={formData.oficioId}
              content={formData.content}
              images={formData.images}
              error={error}
              isLoading={isLoading}
              isImageUploading={isImageUploading}
              isPostBlocked={isPostBlocked}
              onOficioChange={(id) => setFormData((prev) => ({ ...prev, oficioId: id }))}
              onContentChange={(value) => setFormData((prev) => ({ ...prev, content: value }))}
              onImagesChange={(urls) => setFormData((prev) => ({ ...prev, images: urls }))}
              onImagesRemove={(url) => setFormData((prev) => ({ ...prev, images: prev.images.filter((u) => u !== url) }))}
              onUploadStart={() => setIsImageUploading(true)}
              onUploadEnd={() => setIsImageUploading(false)}
            />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
