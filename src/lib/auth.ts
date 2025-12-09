import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";

export async function getCurrentUserId() {
  const session = await auth();
  if (!session?.user?.email) return null;

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true }
  });

  return user?.id || null;
}
