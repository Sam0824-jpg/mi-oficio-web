import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { headers } from "next/headers";
import jwt from "jsonwebtoken";

const SECRET_KEY = process.env.JWT_SECRET || "secreto_super_seguro";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const headersList = await headers();
        const authHeader = headersList.get("authorization");
        
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return NextResponse.json({ error: "No autorizado" }, { status: 401 });
        }

        const token = authHeader.split(" ")[1];
        let decoded: { userId: number };
        try {
            decoded = jwt.verify(token, SECRET_KEY) as { userId: number };
        } catch {
            return NextResponse.json({ error: "Token inválido" }, { status: 401 });
        }

        const body = await request.json();
        const { status, proposedDates, scheduledDate } = body;

        // Expanded status list
        if (!status || !['ACCEPTED', 'REJECTED', 'PROPOSED', 'SCHEDULED', 'COMPLETED', 'CANCELLED'].includes(status)) {
            return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
        }

        const prisma = getPrisma();
        const { id } = await params;
        const requestId = parseInt(id);

        const serviceRequest = await prisma.serviceRequest.findUnique({
            where: { id: requestId },
            include: { oficio: true }
        });

        if (!serviceRequest) {
            return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });
        }

        // PERMISSION CHECK
        const isOwner = serviceRequest.oficio.ownerId === decoded.userId;
        const isClient = serviceRequest.clientId === decoded.userId;

        if (!isOwner && !isClient) {
            return NextResponse.json({ error: "No tienes permiso para modificar esta solicitud" }, { status: 403 });
        }

        // Specific Roles Logic
        // Owner typically proposes (PROPOSED) or Accepts (ACCEPTED) or Rejects (REJECTED)
        // Client typically Confirms (SCHEDULED) or Cancels (CANCELLED)

        const updateData: any = { status };
        if (proposedDates) updateData.proposedDates = proposedDates;
        if (scheduledDate) updateData.scheduledDate = new Date(scheduledDate);

        const updatedRequest = await prisma.serviceRequest.update({
            where: { id: requestId },
            data: updateData
        });

        // NOTIFICATIONS LOGIC (Simplified)
        if (status === 'PROPOSED' && isOwner) {
            // Notify Client
             await prisma.notification.create({
                data: {
                    userId: serviceRequest.clientId,
                    title: "Nueva propuesta de fecha",
                    message: `El profesional de ${serviceRequest.oficio.titulo} ha propuesto fechas para tu servicio.`,
                    type: "PROPOSAL_RECEIVED",
                    link: "/profile" // Redirect to requests list
                }
            });
        } else if (status === 'SCHEDULED' && isClient) {
            // Notify Owner
             await prisma.notification.create({
                data: {
                    userId: serviceRequest.oficio.ownerId,
                    title: "Servicio Agendado",
                    message: `El cliente ha confirmado la fecha del servicio para el ${new Date(scheduledDate).toLocaleDateString()}.`,
                    type: "SCHEDULE_CONFIRMED",
                    link: "/agenda"
                }
            });
        }

        return NextResponse.json(updatedRequest);

    } catch (error) {
        console.error("Error updating request:", error);
        return NextResponse.json({ error: "Error al actualizar solicitud" }, { status: 500 });
    }
}
