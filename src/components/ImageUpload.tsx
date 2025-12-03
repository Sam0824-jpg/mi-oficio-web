"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Image as ImageIcon, X, Upload, Loader2 } from "lucide-react";
import Image from "next/image";
import { optimizeImage } from "@/lib/utils";

interface ImageUploadProps {
  value: string | string[];
  onChange: (url: string | string[]) => void;
  onRemove: (url: string) => void;
  disabled?: boolean;
  maxFiles?: number;
}

export default function ImageUpload({
  value,
  onChange,
  onRemove,
  disabled,
  maxFiles = 1
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const urls = Array.isArray(value) ? value : (value ? [value] : []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    setIsUploading(true);
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        throw new Error("Upload failed");
      }

      const data = await res.json();
      
      if (maxFiles === 1) {
        onChange(data.url);
      } else {
        onChange([...urls, data.url]);
      }
    } catch (error) {
      console.error("Error uploading image:", error);
      alert("Error al subir la imagen. Inténtalo de nuevo.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4">
        {urls.map((url) => (
          <div key={url} className="relative w-[200px] h-[200px] rounded-md overflow-hidden border">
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
            <Image
              fill
              className="object-cover"
              alt="Image"
              src={optimizeImage(url, 200)}
            />
          </div>
        ))}
      </div>
      
      {urls.length < maxFiles && (
        <div>
            <input 
                type="file" 
                accept="image/*"
                className="hidden"
                ref={fileInputRef}
                onChange={handleUpload}
                disabled={disabled || isUploading}
            />
            <Button
                type="button"
                disabled={disabled || isUploading}
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
                className="w-full md:w-auto"
            >
                {isUploading ? (
                    <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Subiendo...
                    </>
                ) : (
                    <>
                        <Upload className="h-4 w-4 mr-2" />
                        Subir Imagen
                    </>
                )}
            </Button>
        </div>
      )}
    </div>
  );
}
