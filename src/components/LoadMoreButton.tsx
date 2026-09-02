"use client";

import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export function LoadMoreButton({
  hasMore,
  loading,
  onClick,
}: {
  hasMore: boolean;
  loading: boolean;
  onClick: () => void;
}) {
  if (!hasMore) return null;
  return (
    <div className="flex justify-center pt-4">
      <Button
        type="button"
        variant="outline"
        className="rounded-full"
        onClick={onClick}
        disabled={loading}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Cargar más"}
      </Button>
    </div>
  );
}
