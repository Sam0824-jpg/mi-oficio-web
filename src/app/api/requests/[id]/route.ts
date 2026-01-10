import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth();
        
        if (!session?.user?.email) {
            return NextResponse.json({ error: "No autorizado" }, { status: 401 });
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

        // Get requesting user
        const user = await prisma.user.findUnique({ where: { email: session.user.email } });
        if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 401 });

        const serviceRequest = await prisma.serviceRequest.findUnique({
            where: { id: requestId },
            include: { 
                oficio: {
                    include: {
                        owner: { select: { email: true, name: true, id: true } } // Added id selection
                    }
                },
                client: { select: { id: true, email: true, name: true } } 
            }
        });

        if (!serviceRequest) {
            return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });
        }

        // PERMISSION CHECK
        const isOwner = serviceRequest.oficio.ownerId === user.id;
        const isClient = serviceRequest.clientId === user.id;

        if (!isOwner && !isClient) {
            return NextResponse.json({ error: "No tienes permiso para modificar esta solicitud" }, { status: 403 });
        }

        // --- SUBSCRIPTION CHECK FOR AGENDA USAGE ---
        // If status involves scheduling (PROPOSED or SCHEDULED), check if Owner can use agenda
        if (status === 'PROPOSED' || status === 'SCHEDULED') {
             // We need owner's subscriptions. 
             // Currently serviceRequest.oficio.owner only selects email/name/id. 
             // We must fetch full user or sub relations.
             const ownerWithSubs = await prisma.user.findUnique({
                 where: { id: serviceRequest.oficio.ownerId },
                 include: { subscriptions: true }
             });

             if (ownerWithSubs) {
                 const { getUserActivePlan, getSubscriptionFeatures } = await import("@/lib/permissions");
                 const plan = getUserActivePlan(ownerWithSubs);
                 const features = getSubscriptionFeatures(plan);
                 
                 if (!features.canUseAgenda) {
                     return NextResponse.json({ 
                        error: "El profesional no tiene habilitada la función de agenda en su plan actual." 
                    }, { status: 403 });
                 }
             }
        }
        // -------------------------------------------

        // Specific Roles Logic
        // Owner typically proposes (PROPOSED) or Accepts (ACCEPTED) or Rejects (REJECTED)
        // Client typically Confirms (SCHEDULED) or Cancels (CANCELLED)

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const updateData: any = { status };
        if (proposedDates) updateData.proposedDates = proposedDates;
        if (scheduledDate) updateData.scheduledDate = new Date(scheduledDate);
        if (body.notificationPreferences) updateData.notificationPreferences = body.notificationPreferences;

        const updatedRequest = await prisma.serviceRequest.update({
            where: { id: requestId },
            data: updateData
        });

        // NOTIFICATIONS LOGIC
        // Only send SCHEDULED notifications if the status CHANGED to SCHEDULED. 
        // If it was already scheduled and we are just updating preferences, skip.
        const wasAlreadyScheduled = serviceRequest.status === 'SCHEDULED';

        if (status === 'REJECTED' && isOwner) {
            // Notify Client via Email
            if (serviceRequest.client.email) {
                const { sendRequestRejectedEmail } = await import("@/lib/email");
                await sendRequestRejectedEmail(
                    serviceRequest.client.email,
                    serviceRequest.client.name || "Cliente",
                    serviceRequest.oficio.titulo
                );
            }
        } else if (status === 'PROPOSED' && isOwner) {
            // Notify Client (System Notification)
             // eslint-disable-next-line @typescript-eslint/no-explicit-any
             await (prisma as any).notification.create({
                data: {
                    userId: serviceRequest.clientId,
                    title: "Nueva propuesta de fecha",
                    message: `El profesional de ${serviceRequest.oficio.titulo} ha propuesto fechas para tu servicio.`,
                    type: "PROPOSAL_RECEIVED",
                    link: "/profile" // Redirect to requests list
                }
            });

            // Send Email Notification
            if (serviceRequest.client.email) {
                const { sendProposalReceivedEmail } = await import("@/lib/email");
                await sendProposalReceivedEmail(
                    serviceRequest.client.email,
                    serviceRequest.client.name || "Cliente",
                    serviceRequest.oficio.titulo,
                    serviceRequest.oficio.owner.name || "Profesional"
                );
            }
        } else if (status === 'SCHEDULED' && isClient && !wasAlreadyScheduled) {
            // Notify Owner (Email + System Notification)
            
            const agendaLink = `/agenda?date=${scheduledDate}`;

            // 1. Send Email
            if (serviceRequest.oficio.owner.email) {
                 const { sendServiceScheduledEmail } = await import("@/lib/email");
                 await sendServiceScheduledEmail(
                    serviceRequest.oficio.owner.email,
                    serviceRequest.oficio.owner.name || "Profesional",
                    serviceRequest.client.name || "Un cliente",
                    serviceRequest.oficio.titulo,
                    new Date(scheduledDate),
                    process.env.NEXT_PUBLIC_APP_URL + agendaLink
                 );
            }

            // 2. System Notification
             // eslint-disable-next-line @typescript-eslint/no-explicit-any
             await (prisma as any).notification.create({
                data: {
                    userId: serviceRequest.oficio.ownerId,
                    title: "Servicio Agendado",
                    message: `El cliente ha confirmado la fecha del servicio para el ${new Date(scheduledDate).toLocaleDateString()}.`,
                    type: "SCHEDULE_CONFIRMED",
                    link: agendaLink
                }
            });
        }

        return NextResponse.json(updatedRequest);

    } catch (error) {
        console.error("Error updating request:", error);
        return NextResponse.json({ error: "Error al actualizar solicitud" }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: "No autorizado" }, { status: 401 });
        }

        const prisma = getPrisma();
        const { id } = await params;
        const requestId = parseInt(id);

        const user = await prisma.user.findUnique({ where: { email: session.user.email } });
        if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 401 });

        const serviceRequest = await prisma.serviceRequest.findUnique({
            where: { id: requestId },
            include: { oficio: true }
        });

        if (!serviceRequest) {
            return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });
        }

        // PERMISSION CHECK: Only Owner or Client can delete
        const isOwner = serviceRequest.oficio.ownerId === user.id;
        const isClient = serviceRequest.clientId === user.id;

        if (!isOwner && !isClient) {
            return NextResponse.json({ error: "No tienes permiso para eliminar esta solicitud" }, { status: 403 });
        }

        await prisma.serviceRequest.delete({
            where: { id: requestId }
        });

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error("Error deleting request:", error);
        return NextResponse.json({ error: "Error al eliminar solicitud" }, { status: 500 });
    }
}
