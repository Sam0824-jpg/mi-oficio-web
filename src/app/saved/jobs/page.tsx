import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { SavedJobsHeader } from "@/components/saved/SavedJobsHeader";
import { SavedJobsList } from "@/components/saved/SavedJobsList";

export default async function SavedJobsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login?callbackUrl=/saved/jobs");
  }

  let userId = parseInt(String((session.user as { id?: string }).id || ""), 10);
  if (!Number.isFinite(userId) || userId <= 0) {
    if (!session.user.email) redirect("/login?callbackUrl=/saved/jobs");
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });
    if (!user) return <div>User not found</div>;
    userId = user.id;
  }

  const savedJobs = await prisma.savedVacante.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      vacante: {
        select: {
          id: true,
          titulo: true,
          descripcion: true,
          sueldo: true,
          creadoEn: true,
          oficio: { select: { titulo: true } },
        },
      },
    },
  });

  return (
    <div className="container max-w-2xl mx-auto py-8 px-4 min-h-screen">
      <SavedJobsHeader />

      <SavedJobsList savedJobs={savedJobs} />
    </div>
  );
}
