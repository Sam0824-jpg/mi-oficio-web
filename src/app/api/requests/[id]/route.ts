import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireVerifiedUser } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { updateRequestBody } from "@/lib/schemas";
import { canTransitionRequest, type RequestActor } from "@/lib/request-transitions";
import { formatMexicoDate, formatMexicoYmd } from "@/lib/mexico-date";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const authz = await requireVerifiedUser();
        if (!authz.ok) return authz.response;

        const parsed = parseBody(updateRequestBody, await request.json());
        if (!parsed.ok) return parsed.response;
        const { status, proposedDates, scheduledDate, notificationPreferences } = parsed.data;

        const prisma = getPrisma();
        const { id } = await params;
        const requestId = parseInt(id, 10);
        if (!Number.isFinite(requestId)) {
            return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
        }

        const userId = authz.userId;

        const serviceRequest = await prisma.serviceRequest.findUnique({
            where: { id: requestId },
            select: {
                status: true,
                clientId: true,
                oficio: {
                    select: {
                        ownerId: true,
                        titulo: true,
                        owner: { select: { email: true, name: true } },
                    },
                },
                client: { select: { email: true, name: true } },
            },
        });

        if (!serviceRequest) {
            return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });
        }

        // PERMISSION CHECK
        const isOwner = serviceRequest.oficio.ownerId === userId;
        const isClient = serviceRequest.clientId === userId;

        if (!isOwner && !isClient) {
            return NextResponse.json({ error: "No tienes permiso para modificar esta solicitud" }, { status: 403 });
        }

        // --- SUBSCRIPTION CHECK FOR AGENDA USAGE ---
        // If status involves scheduling (PROPOSED or SCHEDULED), check if Owner can use agenda
        if (status === 'PROPOSED' || status === 'SCHEDULED') {
             const ownerWithSubs = await prisma.user.findUnique({
                 where: { id: serviceRequest.oficio.ownerId },
                 select: {
                     subscriptions: {
                         select: { planType: true, status: true, currentPeriodEnd: true },
                     },
                 },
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

        const actor: RequestActor = isOwner ? "owner" : "client";
        if (!canTransitionRequest(serviceRequest.status, status, actor)) {
            return NextResponse.json(
                { error: "No puedes cambiar la solicitud a ese estado." },
                { status: 400 }
            );
        }

        const isSameStatus = serviceRequest.status === status;
        const changingSchedule =
            proposedDates !== undefined || scheduledDate !== undefined;
        if (isSameStatus && changingSchedule && status !== "SCHEDULED") {
            return NextResponse.json(
                { error: "No puedes cambiar las fechas en este estado." },
                { status: 400 }
            );
        }
        if (isSameStatus && changingSchedule && status === "SCHEDULED" && !notificationPreferences) {
            return NextResponse.json(
                { error: "La cita ya está confirmada." },
                { status: 400 }
            );
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const updateData: any = { status };
        if (proposedDates) updateData.proposedDates = proposedDates;
        if (scheduledDate) updateData.scheduledDate = new Date(scheduledDate);
        if (notificationPreferences) updateData.notificationPreferences = notificationPreferences;

        const updatedRequest = await prisma.serviceRequest.update({
            where: { id: requestId },
            data: updateData,
            select: { id: true, status: true },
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
            const confirmedAt = scheduledDate != null ? new Date(scheduledDate) : new Date();
            const agendaLink = `/agenda?date=${formatMexicoYmd(confirmedAt)}`;

            if (serviceRequest.oficio.owner.email) {
                 const { sendServiceScheduledEmail } = await import("@/lib/email");
                 await sendServiceScheduledEmail(
                    serviceRequest.oficio.owner.email,
                    serviceRequest.oficio.owner.name || "Profesional",
                    serviceRequest.client.name || "Un cliente",
                    serviceRequest.oficio.titulo,
                    confirmedAt,
                    process.env.NEXT_PUBLIC_APP_URL + agendaLink
                 );
            }

             // eslint-disable-next-line @typescript-eslint/no-explicit-any
             await (prisma as any).notification.create({
                data: {
                    userId: serviceRequest.oficio.ownerId,
                    title: "Servicio Agendado",
                    message: `El cliente ha confirmado la fecha del servicio para el ${formatMexicoDate(confirmedAt)}.`,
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
        const authz = await requireVerifiedUser();
        if (!authz.ok) return authz.response;

        const prisma = getPrisma();
        const { id } = await params;
        const requestId = parseInt(id, 10);
        if (!Number.isFinite(requestId)) {
            return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
        }

        const userId = authz.userId;

        const serviceRequest = await prisma.serviceRequest.findUnique({
            where: { id: requestId },
            select: { id: true, clientId: true, oficio: { select: { ownerId: true } } },
        });

        if (!serviceRequest) {
            return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });
        }

        // PERMISSION CHECK: Only Owner or Client can delete
        const isOwner = serviceRequest.oficio.ownerId === userId;
        const isClient = serviceRequest.clientId === userId;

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
