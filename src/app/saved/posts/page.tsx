import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { SavedPostsHeader } from "@/components/saved/SavedPostsHeader";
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
      <SavedPostsHeader />

      <SavedPostsList savedPosts={user.savedPosts} />
    </div>
  );
}
