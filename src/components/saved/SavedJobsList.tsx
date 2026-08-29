import { Briefcase } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SavedJobCard } from "@/components/SavedJobCard";

export type SavedJobItem = {
  id: number;
  vacante: { id: number };
};

export function SavedJobsList({ savedJobs }: { savedJobs: SavedJobItem[] }) {
  if (savedJobs.length === 0) {
    return (
      <div className="text-center py-16 bg-muted/20 rounded-xl border border-dashed">
        <Briefcase className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
        <h3 className="text-lg font-semibold text-muted-foreground">No tienes empleos guardados</h3>
        <p className="text-sm text-muted-foreground mb-4">Explora las ofertas y guarda las que te interesen.</p>
        <Button asChild>
          <Link href="/empleos">Buscar Empleos</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {savedJobs.map((saved) => (
        <SavedJobCard key={saved.id} vacante={saved.vacante} savedId={saved.id} />
      ))}
    </div>
  );
}
