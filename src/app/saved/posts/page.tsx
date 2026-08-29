import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { BookmarkCheck } from "lucide-react";
import { SavedPostsList } from "@/components/saved/SavedPostsList";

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

  return (
    <div className="container max-w-2xl mx-auto py-8 px-4 min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookmarkCheck className="h-6 w-6 text-primary" /> Publicaciones Guardadas
        </h1>
        <p className="text-muted-foreground text-sm">Posts que has guardado para ver después.</p>
      </div>

      <SavedPostsList savedPosts={user.savedPosts} />
    </div>
  );
}
