import { BookmarkCheck } from "lucide-react";

export function SavedPostsHeader() {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <BookmarkCheck className="h-6 w-6 text-primary" /> Publicaciones Guardadas
      </h1>
      <p className="text-muted-foreground text-sm">Posts que has guardado para ver después.</p>
    </div>
  );
}
