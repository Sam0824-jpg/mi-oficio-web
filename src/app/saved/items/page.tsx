import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { BookmarkCheck, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function SavedItemsPage() {
  const session = await auth();
  
  if (!session || !session.user?.email) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: {
        savedItems: {
            include: {
                item: {
                    include: {
                        oficio: true
                    }
                }
            }
        }
    }
  });

  if (!user) return <div>User not found</div>;
  
  const savedItems = user.savedItems;

  return (
    <div className="container max-w-2xl mx-auto py-8 px-4 min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookmarkCheck className="h-6 w-6 text-primary" /> Artículos Guardados
        </h1>
        <p className="text-muted-foreground text-sm">Productos del mercadito que te interesaron.</p>
      </div>

      {savedItems.length === 0 ? (
        <div className="text-center py-16 bg-muted/20 rounded-xl border border-dashed">
            <ShoppingBag className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-semibold text-muted-foreground">No tienes artículos guardados</h3>
            <Button asChild className="mt-4">
                <Link href="/mercado">Ir al Mercadito</Link>
            </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
            {savedItems.map((saved) => (
                <div key={saved.id} className="border rounded-xl overflow-hidden shadow-sm bg-card hover:shadow-md transition-all">
                    <div className="aspect-square bg-muted relative">
                        {saved.item.imageUrl && (
                            <img src={saved.item.imageUrl} className="w-full h-full object-cover" />
                        )}
                        {saved.item.price && (
                             <div className="absolute bottom-1 right-1 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded font-bold">
                                ${saved.item.price}
                             </div>
                        )}
                    </div>
                    <div className="p-3">
                        <h4 className="font-semibold text-sm truncate">{saved.item.name}</h4>
                        <p className="text-xs text-muted-foreground truncate">{saved.item.oficio.titulo}</p>
                    </div>
                </div>
             ))}
        </div>
      )}
    </div>
  );
}
