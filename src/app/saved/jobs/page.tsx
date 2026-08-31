import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { SavedJobsHeader } from "@/components/saved/SavedJobsHeader";
import { SavedJobsList } from "@/components/saved/SavedJobsList";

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

  return (
    <div className="container max-w-2xl mx-auto py-8 px-4 min-h-screen">
      <SavedJobsHeader />

      <SavedJobsList savedJobs={user.savedJobs} />
    </div>
  );
}
