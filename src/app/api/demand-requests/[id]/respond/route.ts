import { NextResponse } from "next/server";
import { requireOficioOwner, requireVerifiedUser } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { sendDemandResponseEmail } from "@/lib/email";
import { parseBody } from "@/lib/parse-body";
import { demandRespondBody } from "@/lib/schemas";

// POST /api/demand-requests/[id]/respond — El negocio acepta o rechaza
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authz = await requireVerifiedUser();
    if (!authz.ok) return authz.response;

    const { id } = await params;
    const requestId = parseInt(id, 10);
    if (!Number.isFinite(requestId)) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    const parsed = parseBody(demandRespondBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { oficioId, status, responseNote } = parsed.data;

    const owner = await requireOficioOwner(oficioId, authz.userId);
    if (!owner.ok) {
      return NextResponse.json({ error: "No tienes permiso para responder con ese negocio" }, { status: 403 });
    }

    const prisma = getPrisma();
    const trimmedNote = responseNote?.trim() || null;

    const response = await prisma.demandResponse.update({
      where: { requestId_oficioId: { requestId, oficioId } },
      data: { status, responseNote: trimmedNote },
      select: {
        id: true,
        status: true,
        request: {
          select: {
            description: true,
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
        status,
        trimmedNote
      ).catch(err => console.error("Error sending demand response email:", err));
    }

    return NextResponse.json({ success: true, response });
  } catch (error) {
    console.error("Error responding to demand:", error);
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}
