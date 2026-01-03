import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { BookmarkCheck, FileText } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default async function SavedPostsPage() {
  const session = await auth();
  
  if (!session || !session.user?.email) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: {
        savedPosts: {
            include: {
                post: {
                     include: {
                        author: true,
                        oficio: true
                     }
                }
            }
        }
    }
  });

  if (!user) return <div>User not found</div>;
  
  const savedPosts = user.savedPosts;

  return (
    <div className="container max-w-2xl mx-auto py-8 px-4 min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookmarkCheck className="h-6 w-6 text-primary" /> Publicaciones Guardadas
        </h1>
        <p className="text-muted-foreground text-sm">Posts que has guardado para ver después.</p>
      </div>

      {savedPosts.length === 0 ? (
        <div className="text-center py-16 bg-muted/20 rounded-xl border border-dashed">
            <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-semibold text-muted-foreground">No tienes publicaciones guardadas</h3>
            <Button asChild className="mt-4">
                <Link href="/">Ir al Inicio</Link>
            </Button>
        </div>
      ) : (
        <div className="space-y-4">
            {savedPosts.map((saved) => (
                <div key={saved.id} className="p-4 border rounded-xl shadow-sm bg-card">
                    <p className="text-sm font-semibold">{saved.post.author.name} {saved.post.oficio ? `- ${saved.post.oficio.titulo}` : ''}</p>
                    <p className="text-sm mt-1">{saved.post.content}</p>
                    <p className="text-xs text-muted-foreground mt-2">Guardado el {new Date(saved.createdAt).toLocaleDateString()}</p>
                    {/* Add unsave logic here later if needed */}
                </div>
             ))}
        </div>
      )}
    </div>
  );
}
