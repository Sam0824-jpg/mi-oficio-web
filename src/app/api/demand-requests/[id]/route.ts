import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";

// GET /api/demand-requests/[id] — Detalles de una solicitud + respuestas (para el cliente)
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.email) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

    const { id } = await params;
    const requestId = parseInt(id);

    const demandRequest = await prisma.demandRequest.findFirst({
      where: { id: requestId, clientId: user.id },
      include: {
        responses: {
          include: {
            oficio: {
              select: {
                id: true,
                titulo: true,
                logo: true,
                ownerId: true,
                telefono: true,
                whatsapp: true,
                localidad: true,
                estado: true,
                avgRating: true,
                _count: { select: { reviews: true } },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!demandRequest) return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });

    return NextResponse.json(demandRequest);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
