"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Image as ImageIcon, X, Upload, Loader2 } from "lucide-react";
import Image from "next/image";
import { cn, optimizeImage } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

interface ImageUploadProps {
  value: string | string[];
  onChange: (url: string | string[]) => void;
  onRemove: (url: string) => void;
  disabled?: boolean;
  maxFiles?: number;
  className?: string; // Applied to PREVIEW containers
  buttonClassName?: string; // Applied to BUTTON trigger
  layout?: "horizontal" | "vertical";
  onUploadStart?: () => void;
  onUploadEnd?: () => void;
  onLimitReached?: () => void;
}

export default function ImageUpload({
  value,
  onChange,
  onRemove,
  disabled,
  maxFiles = 1,
  className,
  buttonClassName,
  layout = "horizontal",
  onUploadStart,
  onUploadEnd,
  onLimitReached
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadBusyRef = useRef(false);

  const urls = Array.isArray(value) ? value : (value ? [value] : []);

  // Helper to compress image
  const compressImage = async (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
        if (!file.type.startsWith('image/')) {
            resolve(file);
            return;
        }

        const img = document.createElement('img');
        const reader = new FileReader();

        reader.onload = (e) => {
            img.src = e.target?.result as string;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
                const MAX_WIDTH = 1280;

                if (width > MAX_WIDTH) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                }

                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    resolve(file);
                    return;
                }

                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob((blob) => {
                    if (blob) {
                        resolve(blob);
                    } else {
                        resolve(file); // Fallback
                    }
                }, 'image/jpeg', 0.8); // Compress to JPEG 80%
            };
            img.onerror = (err) => resolve(file); // Fallback on error
        };
        reader.onerror = (err) => resolve(file); // Fallback
        reader.readAsDataURL(file);
    });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isUploading || uploadBusyRef.current) return;
    if (!e.target.files || e.target.files.length === 0) return;

    const files = Array.from(e.target.files);
    
    // Check if adding these files exceeds maxFiles
    const remainingSlots = maxFiles - urls.length;

    if (files.length > remainingSlots) {
        toast.error("Has excedido el límite de imágenes de tu plan. Por favor, actualiza tu plan para subir más fotos.");
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
    }
    
    const filesToUpload = files;

    uploadBusyRef.current = true;
    setIsUploading(true);
    if (onUploadStart) onUploadStart();

    // Optimistic Preview (only for the first one?) or simpler just spinner
    // Let's create an array of upload promises
    const uploadPromises = filesToUpload.map(async (file) => {
        
        let fileToUpload = file;
        try {
            const compressedBlob = await compressImage(file);
            // Create a new File from the Blob to keep metadata if needed, or just append blob
            fileToUpload = new File([compressedBlob], file.name.replace(/\.[^/.]+$/, "") + ".jpg", { type: "image/jpeg" });
        } catch (err) {
            console.warn("Compression failed, using original", err);
        }

        const formData = new FormData();
        formData.append("file", fileToUpload);

        try {
            const res = await fetch("/api/upload", {
                method: "POST",
                body: formData,
            });

            if (res.status === 401) {
                window.location.href = loginWithCallback();
                throw new Error("unauthorized");
            }
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(typeof data.error === "string" ? data.error : "Upload failed");
            }
            const data = await res.json();
            return data.url;
        } catch (error) {
            console.error("Error uploading file:", error);
            throw error;
        }
    });

    try {
        const results = await Promise.allSettled(uploadPromises);
        const successfulUrls = results
            .filter((r): r is PromiseFulfilledResult<string> => r.status === "fulfilled" && typeof r.value === "string")
            .map((r) => r.value);
        const firstError = results.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
        
        if (successfulUrls.length < filesToUpload.length) {
            const message = firstError?.reason instanceof Error ? firstError.reason.message : "";
            if (message !== "unauthorized") {
                toast.error(message && message !== "Upload failed" ? message : "Algunas imágenes no se pudieron subir. Intenta con imágenes más pequeñas.");
            }
        }

        if (successfulUrls.length === 0) return;

        if (maxFiles === 1) {
             onChange(successfulUrls[0]);
        } else {
             onChange([...urls, ...successfulUrls]);
        }

    } catch (error) {
        console.error("Batch upload error:", error);
        toast.error(error instanceof Error && error.message !== "Upload failed" ? error.message : "Error al subir las imágenes.");
    } finally {
        uploadBusyRef.current = false;
        setIsUploading(false);
        if (onUploadEnd) onUploadEnd();
        setLocalPreview(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4">
        {/* Show Local Preview if uploading */}
        {localPreview && (
            <div className={cn("relative rounded-md overflow-hidden border opacity-70", className || "w-[200px] h-[200px]")}>
                <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/10">
                    <Loader2 className="h-8 w-8 animate-spin text-white" />
                </div>
                <img
                    className="w-full h-full object-contain"
                    alt="Preview"
                    src={localPreview}
                />
            </div>
        )}

        {/* Show Existing URLs (hide the one being replaced if maxFiles=1 and we have a preview? No, keep it simple) */}
        {urls.map((url) => (
          // If we are uploading and maxFiles=1, we might want to hide the old image or show it until replaced.
          // But showing the spinner on the new preview is better.
          // If maxFiles=1, we should probably NOT show the old image if we are showing a preview?
          // Let's filter it out if maxFiles=1 and localPreview exists.
          (maxFiles === 1 && localPreview) ? null : (
            <div key={url} className={cn("relative rounded-md overflow-hidden border", className || "w-[200px] h-[200px]")}>
              <div className="z-10 absolute top-2 right-2">
                <Button
                  type="button"
                  onClick={() => onRemove(url)}
                  variant="destructive"
                  size="icon"
                  className="h-6 w-6 rounded-full"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <img
                className="w-full h-full object-contain"
                alt="Image"
                src={url}
                onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.parentElement?.classList.add('bg-red-100', 'flex', 'items-center', 'justify-center', 'p-2');
                    const span = document.createElement('span');
                    span.innerText = 'Error: ' + url;
                    span.className = 'text-[10px] text-red-500 break-all';
                    e.currentTarget.parentElement?.appendChild(span);
                }}
              />
            </div>
          )
        ))}
      </div>
      
      {(urls.length < maxFiles || !!onLimitReached) && (
        <div>
            <input 
                type="file" 
                accept="image/*"
                multiple={maxFiles > 1}
                className="hidden"
                ref={fileInputRef}
                onChange={handleUpload}
                disabled={disabled || isUploading}
            />
            <Button
                type="button"
                disabled={disabled || isUploading}
                variant="secondary"
                onClick={() => {
                    if (urls.length >= maxFiles && onLimitReached) {
                        onLimitReached();
                    } else {
                        fileInputRef.current?.click();
                    }
                }}
                className={cn("w-full md:w-auto", buttonClassName, layout === "vertical" && "h-auto py-3")}
            >
                {isUploading ? (
                    <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Subiendo...
                    </>
                ) : (
                    <div className={cn("flex items-center", layout === "vertical" ? "flex-col gap-1" : "flex-row gap-2")}>
                        <Upload className="h-4 w-4" />
                        <span className={layout === "vertical" ? "text-[10px]" : ""}>Subir Imagen</span>
                    </div>
                )}
            </Button>
        </div>
      )}
    </div>
  );
}
