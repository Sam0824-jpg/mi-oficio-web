"use client";

import { X } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { SafeImage } from "@/components/SafeImage";

export function FeedImageDialog({
  image,
  onClose,
}: {
  image: string | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!image} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black/90 border-none justify-center items-center flex sm:max-w-[90vw] sm:max-h-[90vh]">
        <div className="relative w-full h-full flex items-center justify-center p-4">
          {image && (
            <div className="relative w-full h-[85vh]">
              <SafeImage
                src={image}
                alt="Vista completa"
                fill
                sizes="90vw"
                className="object-contain"
              />
            </div>
          )}
          <button
            className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors z-50"
            onClick={onClose}
          >
            <X className="h-6 w-6" />
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
