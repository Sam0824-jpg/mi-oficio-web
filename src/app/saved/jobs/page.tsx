import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Briefcase, Calendar, DollarSign, BookmarkCheck } from "lucide-react";
import Link from "next/link";
import { SavedJobCard } from "@/components/SavedJobCard"; 

export default async function SavedJobsPage() {
  const session = await auth();
  
  if (!session || !session.user?.email) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: {
        savedJobs: {
            include: {
                vacante: {
                    include: {
                        oficio: true
                    }
                }
            }
        }
    }
  });

  if (!user) return <div>User not found</div>;
  
  const savedJobs = user.savedJobs;

  return (
    <div className="container max-w-2xl mx-auto py-8 px-4 min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookmarkCheck className="h-6 w-6 text-primary" /> Empleos Guardados
        </h1>
        <p className="text-muted-foreground text-sm">Tus vacantes de interés almacenadas.</p>
      </div>

      {savedJobs.length === 0 ? (
        <div className="text-center py-16 bg-muted/20 rounded-xl border border-dashed">
            <Briefcase className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-semibold text-muted-foreground">No tienes empleos guardados</h3>
            <p className="text-sm text-muted-foreground mb-4">Explora las ofertas y guarda las que te interesen.</p>
            <Button asChild>
                <Link href="/empleos">Buscar Empleos</Link>
            </Button>
        </div>
      ) : (
        <div className="space-y-4">
            {savedJobs.map((saved) => (
                <SavedJobCard key={saved.id} vacante={saved.vacante} savedId={saved.id} />
             ))}
        </div>
      )}
    </div>
  );
}
