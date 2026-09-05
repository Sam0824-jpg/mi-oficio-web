import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireUserId, requireVerifiedUser } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { createRequestBody } from "@/lib/schemas";
import { clampLimit } from "@/lib/cursor";

export async function POST(request: Request) {
    try {
        const authz = await requireVerifiedUser();
        if (!authz.ok) return authz.response;
        const userId = authz.userId;

        const parsed = parseBody(createRequestBody, await request.json());
        if (!parsed.ok) return parsed.response;
        const { oficioId, description } = parsed.data;

        const prisma = getPrisma();
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { name: true },
        });

        const newRequest = await prisma.serviceRequest.create({
            data: {
                clientId: userId,
                oficioId,
                description,
                status: "PENDING"
            },
            select: { id: true },
        });

        const oficio = await prisma.oficio.findUnique({
            where: { id: oficioId },
            select: {
                titulo: true,
                owner: { select: { email: true } },
            },
        });

        if (oficio?.owner?.email) {
            const { sendServiceRequestEmail } = await import("@/lib/email");
            await sendServiceRequestEmail(
                oficio.owner.email,
                user?.name || "Un cliente",
                oficio.titulo,
                description
            );
        }

        return NextResponse.json(newRequest);

    } catch (error) {
        console.error("Error creating request:", error);
        return NextResponse.json({ error: "Error al crear solicitud" }, { status: 500 });
    }
}

export async function GET(request: Request) {
    try {
        const authz = await requireUserId();
        if (!authz.ok) return authz.response;
        const userId = authz.userId;

        const prisma = getPrisma();

        const { searchParams } = new URL(request.url);
        const role = searchParams.get("role"); // 'client' or 'owner'
        const limit = clampLimit(searchParams.get("limit"), 200, 200);

        const oficioIdParam = searchParams.get("oficioId");
        const statusParam = searchParams.get("status");
        const allowedStatus = [
            "PENDING",
            "PROPOSED",
            "SCHEDULED",
            "COMPLETED",
            "REJECTED",
            "CANCELLED",
        ];

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let whereClause: any = {};
        if (role === 'owner') {
            whereClause = { oficio: { ownerId: userId } };
            if (oficioIdParam) {
                const oficioId = parseInt(oficioIdParam, 10);
                if (Number.isFinite(oficioId)) {
                    whereClause.oficioId = oficioId;
                }
            }
        } else {
            whereClause = { clientId: userId };
        }

        if (statusParam && allowedStatus.includes(statusParam)) {
            whereClause.status = statusParam;
        }

        const requests = await prisma.serviceRequest.findMany({
            where: whereClause,
            select: {
                id: true,
                description: true,
                status: true,
                createdAt: true,
                proposedDates: true,
                scheduledDate: true,
                clientId: true,
                notificationPreferences: true,
                oficio: { select: { titulo: true, ownerId: true } },
                client: { select: { name: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: limit,
        });

        return NextResponse.json(requests);

    } catch (error) {
        console.error("Error fetching requests:", error);
        return NextResponse.json({ error: "Error al obtener solicitudes" }, { status: 500 });
    }
}
