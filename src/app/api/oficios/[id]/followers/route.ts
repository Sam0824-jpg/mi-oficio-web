import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const oficioId = parseInt(params.id);
    if (isNaN(oficioId)) {
        return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const prisma = getPrisma();

    // Verify ownership: User must own the Oficio to see followers list
    const oficio = await prisma.oficio.findUnique({
        where: { id: oficioId },
        select: { id: true, ownerId: true }
    });

    if (!oficio) {
        return NextResponse.json({ error: "Perfil no encontrado" }, { status: 404 });
    }

    // Check if session user is the owner
    // If not, deny access (privacy)
    const currentUser = await prisma.user.findUnique({
        where: { email: session.user.email },
        select: { id: true }
    });

    if (!currentUser || currentUser.id !== oficio.ownerId) {
        return NextResponse.json({ error: "No tienes permiso para ver esta lista" }, { status: 403 });
    }

    // Fetch followers
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const followers = await prisma.follow.findMany({
        where: { oficioId: oficioId },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    image: true,
                    email: true, // Only show email to owner
                    createdAt: true
                }
            }
        },
        orderBy: { createdAt: 'desc' }
    });

    // Transform response
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const followersList = followers.map((f: any) => ({
        id: f.user.id,
        name: f.user.name,
        image: f.user.image,
        email: f.user.email,
        followedAt: f.createdAt
    }));

    return NextResponse.json(followersList);

  } catch (error) {
    console.error("Error fetching followers:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
