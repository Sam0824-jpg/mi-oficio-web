"use client";

import { Label } from "@/components/ui/label";
import ImageUpload from "@/components/ImageUpload";

export function CompleteProfileGallery({
  images,
  maxFiles,
  onChange,
  onRemove,
}: {
  images: string[];
  maxFiles: number;
  onChange: (urls: string[]) => void;
  onRemove: (url: string) => void;
}) {
  return (
    <div className="space-y-2 border-t pt-4">
      <Label className="text-sm font-medium">Galería de Trabajos (Opcional)</Label>
      <p className="text-xs text-muted-foreground mb-2">
        Sube algunas fotos de tus trabajos anteriores o productos para que los clientes vean lo que haces. (Máx {maxFiles})
      </p>
      <ImageUpload
        value={images}
        onChange={(urls) => onChange(Array.isArray(urls) ? urls : [urls])}
        onRemove={onRemove}
        maxFiles={maxFiles}
        className="w-24 h-24 sm:w-32 sm:h-32"
      />
    </div>
  );
}
