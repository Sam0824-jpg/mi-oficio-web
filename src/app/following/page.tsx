import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Users } from "lucide-react";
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
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" /> Mis Seguidos
        </h1>
        <p className="text-muted-foreground text-sm">Perfiles y oficios que sigues.</p>
      </div>

      <FollowingList follows={user.follows} />
    </div>
  );
}
