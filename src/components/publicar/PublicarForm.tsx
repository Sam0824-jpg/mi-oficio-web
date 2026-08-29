"use client";

import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import ImageUpload from "@/components/ImageUpload";
import { AccountSelector } from "@/components/AccountSelector";
import type { PublicarOficio } from "@/hooks/usePublicar";

export function PublicarForm({
  oficios,
  oficioId,
  content,
  images,
  error,
  isLoading,
  isImageUploading,
  isPostBlocked,
  onOficioChange,
  onContentChange,
  onImagesChange,
  onImagesRemove,
  onUploadStart,
  onUploadEnd,
}: {
  oficios: PublicarOficio[];
  oficioId: string;
  content: string;
  images: string[];
  error: string | null;
  isLoading: boolean;
  isImageUploading: boolean;
  isPostBlocked: boolean;
  onOficioChange: (id: string) => void;
  onContentChange: (value: string) => void;
  onImagesChange: (urls: string[]) => void;
  onImagesRemove: (url: string) => void;
  onUploadStart: () => void;
  onUploadEnd: () => void;
}) {
  return (
    <>
      {error && (
        <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md">
          {error}
        </div>
      )}

      {oficios.length > 0 && (
        <AccountSelector
          accounts={oficios.map((o) => ({ ...o, name: o.name ?? o.titulo }))}
          selectedId={oficioId}
          onSelect={onOficioChange}
          isMercadoMode={false}
        />
      )}

      {isPostBlocked && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-3 rounded-lg text-sm mt-3">
          ⚠️ <strong>Acción no permitida:</strong> Este perfil es de tipo &quot;Mi Mercadito&quot; y solo puede publicar en la sección de Mercado. Por favor selecciona otro perfil para publicar en el inicio.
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
          value={content}
          onChange={(e) => onContentChange(e.target.value)}
          required
        />
      </div>

      <div className="space-y-4 flex flex-col items-center">
        <label className="text-xl font-bold text-center w-full">
          Imágenes de la Publicación (Opcional)
        </label>

        <div className="w-full max-w-md mx-auto">
          <ImageUpload
            value={images}
            onChange={(urls) => onImagesChange(Array.isArray(urls) ? urls : [urls])}
            onRemove={onImagesRemove}
            maxFiles={10}
            className="w-full aspect-video h-auto rounded-xl border-2 border-dashed border-muted-foreground/25"
            onUploadStart={onUploadStart}
            onUploadEnd={onUploadEnd}
          />
        </div>

        <p className="text-sm text-muted-foreground text-center">
          Sube hasta 10 imágenes para tu anuncio.
        </p>
      </div>

      <Button
        className="w-full"
        disabled={isLoading || isImageUploading || isPostBlocked}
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
    </>
  );
}
