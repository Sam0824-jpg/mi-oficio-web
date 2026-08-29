import { FileText } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export type SavedPostItem = {
  id: number;
  createdAt: Date;
  post: {
    content: string;
    author: { name: string | null };
    oficio: { titulo: string } | null;
  };
};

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
        <div key={saved.id} className="p-4 border rounded-xl shadow-sm bg-card">
          <p className="text-sm font-semibold">{saved.post.author.name} {saved.post.oficio ? `- ${saved.post.oficio.titulo}` : ""}</p>
          <p className="text-sm mt-1">{saved.post.content}</p>
          <p className="text-xs text-muted-foreground mt-2">Guardado el {new Date(saved.createdAt).toLocaleDateString()}</p>
        </div>
      ))}
    </div>
  );
}
