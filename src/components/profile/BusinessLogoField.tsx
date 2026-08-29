"use client";

import { Label } from "@/components/ui/label";
import ImageUpload from "@/components/ImageUpload";

export function BusinessLogoField({
  logo,
  onChange,
}: {
  logo: string;
  onChange: (url: string) => void;
}) {
  return (
    <div className="flex flex-col items-center space-y-4 mb-6">
      <Label className="text-base font-medium">Logo del Negocio</Label>
      <div className="flex justify-center">
        <ImageUpload
          value={logo}
          onChange={(url) => onChange(url as string)}
          onRemove={() => onChange("")}
          className="w-32 h-32"
        />
      </div>
    </div>
  );
}
