"use client";

import { Image as ImageIcon } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SafeImage } from "@/components/SafeImage";
import type { OficioProfile } from "./types";

export function PublicProfileGallery({ oficio }: { oficio: OficioProfile }) {
  if (!oficio.fotos || oficio.fotos.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">Este profesional aún no ha subido fotos de sus trabajos.</p>
    );
  }

  return (
    <Tabs defaultValue="WORK" className="w-full">
         <TabsList className="mb-4 flex h-10 w-full justify-stretch rounded-none border-b border-border/60 bg-transparent p-0">
            <TabsTrigger value="WORK" className="h-10 flex-1 rounded-none border-0 border-b-2 border-transparent bg-transparent px-1 text-xs shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:border-foreground dark:data-[state=active]:bg-transparent sm:text-sm">Trabajos</TabsTrigger>
            <TabsTrigger value="MENU" className="h-10 flex-1 rounded-none border-0 border-b-2 border-transparent bg-transparent px-1 text-xs shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:border-foreground dark:data-[state=active]:bg-transparent sm:text-sm">Información</TabsTrigger>
            <TabsTrigger value="CERTIFICATION" className="h-10 flex-1 rounded-none border-0 border-b-2 border-transparent bg-transparent px-1 text-xs shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:border-foreground dark:data-[state=active]:bg-transparent sm:text-sm">Certificaciones</TabsTrigger>
        </TabsList>

        {["WORK", "MENU", "CERTIFICATION"].map((category) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const photos = oficio.fotos.filter((f: any) => (f.category || 'WORK') === category);
            return (
                <TabsContent key={category} value={category} className="mt-0">
                    {photos.length > 0 ? (
                        <div className="space-y-4">
                            <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
                                <ImageIcon className="h-5 w-5 text-primary" /> {category === 'WORK' ? 'Trabajos Realizados' : category === 'MENU' ? 'Información' : 'Certificaciones y Diplomas'}
                            </h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                                {photos.map((foto: any) => (
                                    <Dialog key={foto.id}>
                                        <DialogTrigger asChild>
                                            <div className="group relative aspect-[4/5] rounded-xl overflow-hidden border bg-muted shadow-sm hover:shadow-md transition-all cursor-pointer">
                                                <SafeImage src={foto.url} alt="Imagen de galería" fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover transition-transform duration-500 group-hover:scale-110" />
                                                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                    <span className="text-white font-medium text-sm bg-black/50 px-3 py-1 rounded-full">Ver</span>
                                                </div>
                                            </div>
                                        </DialogTrigger>
                                        <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden bg-black/90 border-none">
                                            <div className="relative w-full h-full flex items-center justify-center p-4">
                                            <div className="relative w-full h-[85vh]">
                                                <SafeImage
                                                    src={foto.url}
                                                    alt="Vista completa"
                                                    fill
                                                    sizes="90vw"
                                                    className="object-contain"
                                                />
                                            </div>
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground">No hay imágenes en esta categoría.</p>
                    )}
                </TabsContent>
            );
        })}
    </Tabs>
  );
}
