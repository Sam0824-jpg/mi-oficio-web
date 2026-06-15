import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";
import { sendDemandResponseEmail } from "@/lib/email";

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
          include: {
            client: { select: { id: true, name: true, email: true } },
          },
        },
        oficio: {
          select: { titulo: true },
        },
      },
    });

    const client = response.request.client;
    const businessName = response.oficio.titulo;
    const trimmedNote = responseNote?.trim() || null;

    // 1. In-app notification
    if (status === "ACCEPTED") {
      await prisma.notification.create({
        data: {
          userId: client.id,
          title: `${businessName} tiene lo que buscas`,
          message: trimmedNote
            ? `"${trimmedNote.slice(0, 120)}"`
            : `${businessName} aceptó tu solicitud. ¡Contáctalo ahora!`,
          type: "DEMAND_ACCEPTED",
          link: `/notifications?demandRequestId=${requestId}`,
        },
      });
    } else {
      await prisma.notification.create({
        data: {
          userId: client.id,
          title: `${businessName} no pudo atender tu solicitud`,
          message: trimmedNote
            ? `"${trimmedNote.slice(0, 120)}"`
            : `Sigue buscando — hay más negocios disponibles.`,
          type: "DEMAND_REJECTED",
          link: `/notifications?demandRequestId=${requestId}`,
        },
      });
    }

    // 2. Email notification to client (non-blocking)
    if (client.email) {
      sendDemandResponseEmail(
        client.email,
        client.name || "Cliente",
        businessName,
        response.request.description,
        status as "ACCEPTED" | "REJECTED",
        trimmedNote
      ).catch(err => console.error("Error sending demand response email:", err));
    }

    return NextResponse.json({ success: true, response });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("Error responding to demand:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
