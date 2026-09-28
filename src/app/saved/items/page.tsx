import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { BookmarkCheck } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function SavedItemsPage() {
  const session = await auth();

  if (!session || !session.user?.email) {
    redirect("/login?callbackUrl=/saved/items");
  }

  return (
    <div className="container max-w-2xl mx-auto py-8 px-4 min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BookmarkCheck className="h-6 w-6 text-primary" /> Artículos Guardados
        </h1>
      </div>

      <div className="text-center py-16 bg-muted/20 rounded-xl border border-dashed space-y-4">
        <h3 className="text-lg font-semibold">Esta sección no está disponible por ahora</h3>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          Puedes seguir viendo tus publicaciones y empleos guardados.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild variant="outline">
            <Link href="/saved/posts">Publicaciones</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/saved/jobs">Empleos</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
