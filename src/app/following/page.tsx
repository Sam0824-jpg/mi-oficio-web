import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { FollowingHeader } from "@/components/following/FollowingHeader";
import { FollowingList } from "@/components/following/FollowingList";

export default async function FollowingPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login?callbackUrl=/following");
  }

  let userId = parseInt(String((session.user as { id?: string }).id || ""), 10);
  if (!Number.isFinite(userId) || userId <= 0) {
    if (!session.user.email) redirect("/login?callbackUrl=/following");
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });
    if (!user) return <div>User not found</div>;
    userId = user.id;
  }

  const follows = await prisma.follow.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      createdAt: true,
      oficio: {
        select: {
          id: true,
          ownerId: true,
          titulo: true,
          logo: true,
        },
      },
    },
  });

  return (
    <div className="container max-w-2xl mx-auto py-8 px-4 min-h-screen">
      <FollowingHeader />

      <FollowingList follows={follows} />
    </div>
  );
}
