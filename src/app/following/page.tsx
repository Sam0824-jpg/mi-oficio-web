import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { FollowingHeader } from "@/components/following/FollowingHeader";
import { FollowingList } from "@/components/following/FollowingList";

export default async function FollowingPage() {
  const session = await auth();
  
  if (!session || !session.user?.email) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: {
        follows: {
            include: {
                oficio: true
            }
        }
    }
  });

  if (!user) return <div>User not found</div>;

  return (
    <div className="container max-w-2xl mx-auto py-8 px-4 min-h-screen">
      <FollowingHeader />

      <FollowingList follows={user.follows} />
    </div>
  );
}
