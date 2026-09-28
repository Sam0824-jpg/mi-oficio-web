import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { SavedPostsHeader } from "@/components/saved/SavedPostsHeader";
import { SavedPostsList } from "@/components/saved/SavedPostsList";

export default async function SavedPostsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login?callbackUrl=/saved/posts");
  }

  let userId = parseInt(String((session.user as { id?: string }).id || ""), 10);
  if (!Number.isFinite(userId) || userId <= 0) {
    if (!session.user.email) redirect("/login?callbackUrl=/saved/posts");
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });
    if (!user) return <div>User not found</div>;
    userId = user.id;
  }

  const savedPosts = await prisma.savedPost.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      createdAt: true,
      post: {
        select: {
          id: true,
          content: true,
          author: { select: { name: true } },
          oficio: { select: { titulo: true } },
        },
      },
    },
  });

  return (
    <div className="container max-w-2xl mx-auto py-8 px-4 min-h-screen">
      <SavedPostsHeader />

      <SavedPostsList savedPosts={savedPosts} />
    </div>
  );
}
