import { BookmarkCheck } from "lucide-react";

export function SavedJobsHeader() {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <BookmarkCheck className="h-6 w-6 text-primary" /> Empleos Guardados
      </h1>
      <p className="text-muted-foreground text-sm">Tus vacantes de interés almacenadas.</p>
    </div>
  );
}
