import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

// GET /api/demand-requests/[id] — Detalles de una solicitud + respuestas (para el cliente)
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;

    const prisma = getPrisma();
    const { id } = await params;
    const requestId = parseInt(id, 10);
    if (!Number.isFinite(requestId)) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    const demandRequest = await prisma.demandRequest.findFirst({
      where: { id: requestId, clientId: authz.userId },
      select: {
        id: true,
        description: true,
        imageUrl: true,
        scope: true,
        responses: {
          select: {
            id: true,
            status: true,
            responseNote: true,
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
  } catch (error) {
    console.error("Error fetching demand request:", error);
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}
