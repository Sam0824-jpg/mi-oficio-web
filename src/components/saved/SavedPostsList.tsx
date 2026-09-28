"use client";

import { useState, useRef } from "react";
import { FileText, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

export type SavedPostItem = {
  id: number;
  createdAt: Date | string;
  post: {
    id: number;
    content: string;
    author: { name: string | null };
    oficio: { titulo: string } | null;
  };
};

function SavedPostCard({ saved }: { saved: SavedPostItem }) {
  const [loading, setLoading] = useState(false);
  const busyRef = useRef(false);
  const router = useRouter();

  const handleUnsave = async () => {
    if (loading || busyRef.current) return;
    busyRef.current = true;
    setLoading(true);
    try {
      const res = await fetch("/api/posts/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: saved.post.id }),
      });
      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (res.ok) {
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudo quitar la publicación guardada.");
      }
    } catch {
      toast.error("No se pudo quitar la publicación guardada.");
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="p-4 border rounded-xl shadow-sm bg-card">
      <div className="flex justify-between items-start gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{saved.post.author.name} {saved.post.oficio ? `- ${saved.post.oficio.titulo}` : ""}</p>
          <p className="text-sm mt-1">{saved.post.content}</p>
          <p className="text-xs text-muted-foreground mt-2">Guardado el {new Date(saved.createdAt).toLocaleDateString()}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-red-400 hover:text-red-600 hover:bg-red-50 shrink-0"
          onClick={() => void handleUnsave()}
          disabled={loading}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function SavedPostsList({ savedPosts }: { savedPosts: SavedPostItem[] }) {
  if (savedPosts.length === 0) {
    return (
      <div className="text-center py-16 bg-muted/20 rounded-xl border border-dashed">
        <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
        <h3 className="text-lg font-semibold text-muted-foreground">No tienes publicaciones guardadas</h3>
        <Button asChild className="mt-4">
          <Link href="/">Ir al Inicio</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {savedPosts.map((saved) => (
        <SavedPostCard key={saved.id} saved={saved} />
      ))}
    </div>
  );
}
