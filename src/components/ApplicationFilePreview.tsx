"use client";

import { useState } from "react";
import { FileText, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { optimizeImage } from "@/lib/utils";
import { isCloudinaryHost } from "@/lib/media";

interface ApplicationFilePreviewProps {
  url: string;
}

export function ApplicationFilePreview({ url }: ApplicationFilePreviewProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  if (!isCloudinaryHost(url)) {
    return (
      <div className="text-center">
        <div className="bg-muted p-4 rounded-lg mb-4">
          <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm font-medium">Archivo no disponible</p>
        </div>
      </div>
    );
  }

  const isImage = url.match(/\.(jpeg|jpg|gif|png|webp)$/i);
  const isPdf = url.match(/\.pdf$/i);

  if (isImage) {
    return (
      <div className="relative w-full rounded-lg overflow-hidden border mb-4 bg-muted/10 min-h-[200px] flex flex-col items-center justify-center">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted/10">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}
        <img
          src={optimizeImage(url, 800)}
          alt="Documento Adjunto"
          className={`w-full h-auto object-contain max-h-[500px] ${loading ? "opacity-0" : "opacity-100"} transition-opacity duration-300`}
          onLoad={() => setLoading(false)}
          onError={() => { setLoading(false); setError(true); }}
        />
        {error && <p className="text-sm text-red-500">Error al cargar imagen</p>}
        
        <div className="mt-2">
            <Button asChild variant="outline" size="sm">
            <a href={url} target="_blank" rel="noopener noreferrer">
                <Download className="mr-2 h-4 w-4" /> Descargar Original
            </a>
            </Button>
        </div>
      </div>
    );
  }

  if (isPdf) {
    return (
      <div className="w-full text-center">
        <div className="relative w-full h-[500px] mb-4 border rounded-lg overflow-hidden bg-muted">
            {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white z-10">
                <div className="flex flex-col items-center gap-2">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">Cargando documento...</p>
                </div>
            </div>
            )}
            <iframe
            src={url}
            className="w-full h-full"
            title="Vista previa del PDF"
            sandbox=""
            onLoad={() => setLoading(false)}
            />
        </div>
        <Button asChild variant="outline" size="sm">
          <a href={url} target="_blank" rel="noopener noreferrer">
            <Download className="mr-2 h-4 w-4" /> Descargar Original
          </a>
        </Button>
      </div>
    );
  }

  // Fallback for other file types
  return (
    <div className="text-center">
      <div className="bg-muted p-4 rounded-lg mb-4">
        <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm font-medium">Vista previa no disponible</p>
      </div>
      <Button asChild>
        <a href={url} target="_blank" rel="noopener noreferrer">
          <Download className="mr-2 h-4 w-4" /> Descargar Archivo
        </a>
      </Button>
    </div>
  );
}
