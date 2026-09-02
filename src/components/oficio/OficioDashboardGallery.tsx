import { Image as ImageIcon } from "lucide-react";
import { SafeImage } from "@/components/SafeImage";

export function OficioDashboardGallery({ fotos }: { fotos: { id: number; url: string }[] }) {
  return (
    <div className="pt-4 space-y-6 mt-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-base flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-primary" /> Galería de Trabajos
        </h3>
      </div>

      {fotos && fotos.length > 0 ? (
        <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
          {fotos.map((foto) => (
            <div key={foto.id} className="relative aspect-square rounded-lg overflow-hidden border bg-muted shadow-sm">
              <SafeImage src={foto.url} alt="Imagen de galería" fill sizes="(max-width: 768px) 33vw, 25vw" className="object-cover" />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 bg-muted/30 rounded-xl border border-dashed">
          <ImageIcon className="h-6 w-6 mx-auto mb-2 text-muted-foreground opacity-50" />
          <p className="text-sm text-muted-foreground">Tu galería está vacía.</p>
        </div>
      )}
    </div>
  );
}
