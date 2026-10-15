"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SafeImage } from "@/components/SafeImage";
import ImageUpload from "@/components/ImageUpload";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";
import { cn } from "@/lib/utils";

type GalleryPhoto = { id: number; url: string; category?: string | null };

const GROUPS = [
  { id: "WORK", label: "Trabajos" },
  { id: "MENU", label: "Información" },
  { id: "CERTIFICATION", label: "Certificaciones" },
] as const;

export function OficioDashboardGallery({
  oficioId,
  fotos,
  showGallery,
  canAdd,
  galleryLimit,
  onChange,
}: {
  oficioId: number;
  fotos: GalleryPhoto[];
  showGallery: boolean;
  canAdd: boolean;
  galleryLimit: number;
  onChange: (fotos: GalleryPhoto[]) => void;
}) {
  const [category, setCategory] = useState<(typeof GROUPS)[number]["id"]>("WORK");
  const [uploading, setUploading] = useState(false);
  const [photoToDelete, setPhotoToDelete] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const uploadBusyRef = useRef(false);
  const deleteBusyRef = useRef(false);
  const atLimit = fotos.length >= galleryLimit;

  const savePhoto = async (url: string | string[]) => {
    const nextUrl = Array.isArray(url) ? url[0] : url;
    if (!nextUrl || uploading || uploadBusyRef.current) return;
    if (!canAdd) {
      toast.error("Tu plan no permite agregar fotos a la galería.");
      return;
    }
    if (atLimit) {
      toast.error("Has alcanzado el límite de imágenes de tu plan.");
      return;
    }

    uploadBusyRef.current = true;
    setUploading(true);
    try {
      const res = await fetch("/api/oficios/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: nextUrl, oficioId, category }),
      });
      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(typeof data.error === "string" ? data.error : "No se pudo guardar la foto.");
        return;
      }
      onChange([...fotos, data]);
    } catch (error) {
      console.error(error);
      toast.error("Error de conexión");
    } finally {
      uploadBusyRef.current = false;
      setUploading(false);
    }
  };

  const deletePhoto = async (photoId: number) => {
    if (deleting || deleteBusyRef.current) return;
    deleteBusyRef.current = true;
    setDeleting(true);
    try {
      const res = await fetch(`/api/oficios/gallery?id=${photoId}`, { method: "DELETE" });
      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudo quitar la foto.");
        return;
      }
      onChange(fotos.filter((foto) => foto.id !== photoId));
      setPhotoToDelete(null);
    } catch (error) {
      console.error(error);
      toast.error("Error de conexión");
    } finally {
      deleteBusyRef.current = false;
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4 pt-4">
      <p className="text-sm text-muted-foreground">
        Estas fotos son las de la pestaña Galería de tu perfil público.
        {!showGallery ? " Ahora mismo esa pestaña está oculta al público." : ""}
      </p>

      {canAdd ? (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => setCategory(group.id)}
                className={cn(
                  "h-8 rounded-full border px-3 text-xs",
                  category === group.id
                    ? "border-foreground font-medium text-foreground"
                    : "border-border text-muted-foreground"
                )}
              >
                {group.label}
              </button>
            ))}
          </div>
          <ImageUpload
            value=""
            onChange={(url) => {
              void savePhoto(url);
            }}
            onRemove={() => {}}
            maxFiles={1}
            disabled={uploading || atLimit}
            onLimitReached={() => toast.error("Has alcanzado el límite de imágenes de tu plan.")}
            buttonClassName="h-9 w-auto rounded-full border border-border bg-transparent px-3 text-xs shadow-none"
          />
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Tu plan no permite agregar fotos a la galería.</p>
      )}

      {fotos.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay fotos en tu perfil público.</p>
      ) : (
        <div className="space-y-5">
          {GROUPS.map((group) => {
            const photos = fotos.filter((foto) => (foto.category || "WORK") === group.id);
            if (photos.length === 0) return null;
            return (
              <section key={group.id} className="space-y-2">
                <h3 className="text-sm font-semibold">{group.label}</h3>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {photos.map((foto) => (
                    <div key={foto.id} className="relative aspect-[4/5] overflow-hidden rounded-lg bg-muted">
                      <Dialog>
                        <DialogTrigger asChild>
                          <button type="button" className="relative block h-full w-full" aria-label="Ver imagen">
                            <SafeImage
                              src={foto.url}
                              alt="Imagen de galería"
                              fill
                              sizes="(max-width: 768px) 33vw, 25vw"
                              className="object-cover"
                            />
                          </button>
                        </DialogTrigger>
                        <DialogContent className="max-w-3xl overflow-hidden border-none bg-black/90 p-0">
                          <DialogTitle className="sr-only">Imagen de galería</DialogTitle>
                          <div className="relative h-[70vh] w-full">
                            <SafeImage src={foto.url} alt="Vista completa" fill sizes="90vw" className="object-contain" />
                          </div>
                        </DialogContent>
                      </Dialog>
                      <button
                        type="button"
                        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-foreground"
                        aria-label="Quitar foto"
                        onClick={() => setPhotoToDelete(foto.id)}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={photoToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPhotoToDelete(null);
        }}
        title="¿Quitar esta foto?"
        description="Dejará de mostrarse en la galería de tu perfil público."
        confirmLabel="Quitar"
        loading={deleting}
        onConfirm={() => {
          if (photoToDelete !== null) void deletePhoto(photoToDelete);
        }}
      />
    </div>
  );
}
