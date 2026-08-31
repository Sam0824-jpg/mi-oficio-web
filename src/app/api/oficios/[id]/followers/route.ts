import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { clampLimit } from "@/lib/cursor";

export async function GET(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;

    const oficioId = parseInt(params.id, 10);
    if (!Number.isFinite(oficioId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const limit = clampLimit(searchParams.get("limit"), 200, 200);
    const prisma = getPrisma();

    const oficio = await prisma.oficio.findUnique({
      where: { id: oficioId },
      select: { id: true, ownerId: true },
    });

    if (!oficio) {
      return NextResponse.json({ error: "Perfil no encontrado" }, { status: 404 });
    }

    if (authz.userId !== oficio.ownerId) {
      return NextResponse.json({ error: "No tienes permiso para ver esta lista" }, { status: 403 });
    }

    const followers = await prisma.follow.findMany({
      where: { oficioId },
      select: {
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    const followersList = followers.map((f) => ({
      id: f.user.id,
      name: f.user.name,
      image: f.user.image,
      email: f.user.email,
      followedAt: f.createdAt,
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
