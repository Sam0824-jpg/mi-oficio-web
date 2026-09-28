"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { FileText, X, Upload, Loader2, Image as ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

interface FileUploadProps {
  value: string;
  onChange: (url: string) => void;
  onRemove: () => void;
  disabled?: boolean;
  className?: string;
  accept?: string;
  label?: string;
}

export default function FileUpload({
  value,
  onChange,
  onRemove,
  disabled,
  className,
  accept = "image/*,application/pdf",
  label = "Subir Archivo"
}: FileUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadBusyRef = useRef(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isUploading || uploadBusyRef.current) return;
    if (!e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    uploadBusyRef.current = true;
    setIsUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(typeof data.error === "string" ? data.error : "Upload failed");
      }

      const data = await res.json();
      onChange(data.url);
    } catch (error) {
      console.error("Error uploading file:", error);
      toast.error(error instanceof Error && error.message !== "Upload failed" ? error.message : "Error al subir el archivo. Inténtalo de nuevo.");
    } finally {
      uploadBusyRef.current = false;
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const isPdf = value?.toLowerCase().endsWith('.pdf');

  return (
    <div className={cn("space-y-4", className)}>
      {value ? (
        <div className="relative flex items-center p-4 border rounded-xl bg-muted/30">
            <div className="flex items-center gap-3 overflow-hidden">
                {isPdf ? (
                    <div className="h-10 w-10 bg-red-100 text-red-600 rounded-lg flex items-center justify-center shrink-0">
                        <FileText className="h-6 w-6" />
                    </div>
                ) : (
                    <div className="h-10 w-10 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center shrink-0">
                        <ImageIcon className="h-6 w-6" />
                    </div>
                )}
                <div className="truncate">
                    <p className="text-sm font-medium truncate max-w-[200px]">
                        {value.split('/').pop()}
                    </p>
                    <a href={value} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">
                        Ver archivo
                    </a>
                </div>
            </div>
            <Button
                type="button"
                onClick={onRemove}
                variant="ghost"
                size="icon"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-destructive"
            >
                <X className="h-4 w-4" />
            </Button>
        </div>
      ) : (
        <div>
            <input 
                type="file" 
                accept={accept}
                className="hidden"
                ref={fileInputRef}
                onChange={handleUpload}
                disabled={disabled || isUploading}
            />
            <Button
                type="button"
                disabled={disabled || isUploading}
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-dashed border-2 py-8 h-auto flex flex-col gap-2 hover:bg-muted/50"
            >
                {isUploading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                ) : (
                    <Upload className="h-6 w-6 text-muted-foreground" />
                )}
                <span>{isUploading ? "Subiendo..." : label}</span>
                <span className="text-xs text-muted-foreground font-normal">PDF, JPG, PNG (Max 5MB)</span>
            </Button>
        </div>
      )}
    </div>
  );
}
