import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";

// POST /api/demand-requests/[id]/respond — El negocio acepta o rechaza
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.email) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: { oficios: { select: { id: true } } },
    });
    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

    const { id } = await params;
    const requestId = parseInt(id);
    const body = await req.json();
    const { oficioId, status, responseNote } = body;

    // Validate the oficio belongs to this user
    const ownsOficio = user.oficios.some((o) => o.id === oficioId);
    if (!ownsOficio) {
      return NextResponse.json({ error: "No tienes permiso para responder con ese negocio" }, { status: 403 });
    }

    if (!["ACCEPTED", "REJECTED"].includes(status)) {
      return NextResponse.json({ error: "Estado inválido. Usa ACCEPTED o REJECTED" }, { status: 400 });
    }

    // Update response
    const response = await prisma.demandResponse.update({
      where: { requestId_oficioId: { requestId, oficioId } },
      data: { status, responseNote: responseNote?.trim() || null },
      include: {
        request: {
          select: { clientId: true, description: true },
        },
        oficio: {
          select: { titulo: true },
        },
      },
    });

    // If accepted, notify the client
    if (status === "ACCEPTED") {
      await prisma.notification.create({
        data: {
          userId: response.request.clientId,
          title: `${response.oficio.titulo} tiene lo que buscas`,
          message: responseNote?.trim()
            ? `"${responseNote.trim().slice(0, 120)}"`
            : `${response.oficio.titulo} aceptó tu solicitud. ¡Contáctalo ahora!`,
          type: "DEMAND_ACCEPTED",
          link: `/notifications?demandRequestId=${requestId}`,
        },
      });
    }

    return NextResponse.json({ success: true, response });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("Error responding to demand:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
