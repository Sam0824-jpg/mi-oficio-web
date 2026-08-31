"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { usePublicar } from "@/hooks/usePublicar";
import { PublicarForm } from "@/components/publicar/PublicarForm";
import { PublicarHeader, PublicarNav } from "@/components/publicar/PublicarChrome";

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
      <PublicarNav onBack={() => router.back()} />

      <Card className="border-border/60 shadow-lg">
        <PublicarHeader />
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
