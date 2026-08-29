"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

interface ProfileAddButtonProps {
  visible: boolean;
  oficiosCount: number;
  maxProfiles: number;
}

export function ProfileAddButton({ visible, oficiosCount, maxProfiles }: ProfileAddButtonProps) {
  const router = useRouter();

  if (!visible) return null;

  if (oficiosCount >= maxProfiles) {
    return (
      <div className="flex justify-start items-center gap-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/30 px-3 py-1.5 rounded-full border border-dashed border-muted-foreground/30">
          <span className="text-xs font-medium">Límite de perfiles alcanzado ({oficiosCount}/{maxProfiles})</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start items-center gap-4">
      <Button
        variant="outline"
        size="sm"
        className="rounded-full gap-2 whitespace-nowrap bg-background shadow-sm hover:shadow-md transition-all"
        onClick={() => router.push("/profile/complete")}
      >
        <Plus className="h-4 w-4" /> Agregar Perfil
      </Button>
    </div>
  );
}
