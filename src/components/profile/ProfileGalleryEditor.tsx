"use client";

import { useState, useRef } from "react";
import { Loader2 } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

export type GalleryPhoto = {
  id: number;
  url: string;
  category?: string;
};

export function ProfileGalleryEditor({
  oficioId,
  fotos,
  onFotosChange,
  galleryLimit,
}: {
  oficioId: string;
  fotos: GalleryPhoto[];
  onFotosChange: (update: (prev: GalleryPhoto[]) => GalleryPhoto[]) => void;
  galleryLimit: number;
}) {
  const [uploadCategory, setUploadCategory] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [photoToDelete, setPhotoToDelete] = useState<number | null>(null);
  const [deletingPhoto, setDeletingPhoto] = useState(false);
  const uploadBusyRef = useRef(false);
  const deleteBusyRef = useRef(false);

  const handleUploadGallery = async (url: string | string[]) => {
    if (isUploading || uploadBusyRef.current) return;
    const incomingUrls = Array.isArray(url) ? url : [url];
    const newUrls = incomingUrls.filter((u) => u && !fotos.some((f) => f.url === u));

    if (newUrls.length === 0) return;

    uploadBusyRef.current = true;
    setIsUploading(true);
    try {
      const savePromises = newUrls.map((u) =>
        fetch("/api/oficios/gallery", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: u, oficioId, category: uploadCategory }),
        }).then(async (res) => {
          if (res.status === 401) {
            window.location.href = loginWithCallback();
            throw new Error("Debes iniciar sesión.");
          }
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(typeof data.error === "string" ? data.error : "Error saving photo");
          }
          return res.json();
        })
      );

      const results = await Promise.allSettled(savePromises);
      const successfulPhotos = results
        .filter((r): r is PromiseFulfilledResult<GalleryPhoto> => r.status === "fulfilled")
        .map((r) => r.value);

      if (successfulPhotos.length > 0) {
        onFotosChange((prev) => [...prev, ...successfulPhotos]);
      }

      if (results.some((r) => r.status === "rejected")) {
        const first = results.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
        const message = first?.reason instanceof Error ? first.reason.message : "";
        toast.error(message && message !== "Error saving photo" ? message : "Algunas imágenes no se pudieron guardar en la galería.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Error al procesar las imágenes");
    } finally {
      uploadBusyRef.current = false;
      setIsUploading(false);
    }
  };

  const handleDeleteGalleryPhoto = async (photoId: number) => {
    if (deletingPhoto || deleteBusyRef.current) return;
    deleteBusyRef.current = true;
    setDeletingPhoto(true);
    try {
      const res = await fetch(`/api/oficios/gallery?id=${photoId}`, { method: "DELETE" });
      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (res.ok) {
        onFotosChange((prev) => prev.filter((p) => p.id !== photoId));
        setPhotoToDelete(null);
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "Error al eliminar la foto");
      }
    } catch (error) {
      console.error(error);
      toast.error("Error de conexión");
    } finally {
      deleteBusyRef.current = false;
      setDeletingPhoto(false);
    }
  };

  return (
    <>
      <div className="space-y-4 border-t pt-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-image h-5 w-5 text-primary"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
          Galería de Trabajos
        </h3>
        <div className="flex flex-col md:flex-row gap-6 items-start bg-secondary/10 p-6 rounded-2xl border border-border/50">
          <div className="w-full md:w-1/3 space-y-4">
            <label className="text-sm font-medium flex items-center gap-2">
              <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">1</div>
              Elige la categoría
            </label>
            <select
              className="w-full h-10 rounded-lg px-3 bg-background border border-border/50 focus:ring-1 focus:ring-primary text-sm"
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
            >
              <option value="">Selecciona una opción...</option>
              <option value="WORK">📸 Trabajos Realizados</option>
              <option value="MENU">ℹ️ Información</option>
              <option value="CERTIFICATION">🎓 Certificaciones</option>
            </select>
            <p className="text-xs text-muted-foreground pl-8">
              Selecciona correctamente para que aparezca en la pestaña adecuada de tu perfil.
            </p>
          </div>

          <div className="hidden md:block w-px bg-border/50 self-stretch my-2"></div>

          <div className="w-full md:flex-1 space-y-4">
            <label className="text-sm font-medium flex items-center gap-2">
              <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">2</div>
              Sube tu imagen
            </label>

            {uploadCategory ? (
              <div className="animate-in fade-in duration-300">
                <ImageUpload
                  value={(fotos || [])
                    .filter((f) => (f.category || "WORK") === uploadCategory)
                    .map((f) => f.url)}
                  onChange={handleUploadGallery}
                  onRemove={(url) => {
                    const photo = fotos.find((f) => f.url === url);
                    if (photo) setPhotoToDelete(photo.id);
                  }}
                  maxFiles={galleryLimit}
                  onLimitReached={() => {
                    toast.error("Has alcanzado el límite de imágenes de tu plan. Mejora tu plan para subir más.");
                  }}
                />
                {isUploading && (
                  <p className="text-xs text-primary mt-2 flex items-center">
                    <Loader2 className="h-3 w-3 animate-spin mr-1" /> Subiendo...
                  </p>
                )}
              </div>
            ) : (
              <div className="h-32 rounded-xl flex flex-col items-center justify-center text-center p-4 bg-background/50 border border-dashed border-border/40 text-muted-foreground">
                <p className="text-sm font-medium">Esperando selección...</p>
                <p className="text-xs mt-1">Elige una categoría a la izquierda para habilitar la subida.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={photoToDelete !== null}
        onOpenChange={(open) => { if (!open) setPhotoToDelete(null); }}
        title="¿Eliminar esta foto?"
        description="Se quitará de la galería de este perfil. Esta acción no se puede deshacer."
        confirmLabel="Eliminar foto"
        loading={deletingPhoto}
        onConfirm={() => { if (photoToDelete !== null) void handleDeleteGalleryPhoto(photoToDelete); }}
      />
    </>
  );
}
