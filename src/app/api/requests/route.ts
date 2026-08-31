import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { requireUserId } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { createRequestBody } from "@/lib/schemas";
import { clampLimit } from "@/lib/cursor";

export async function POST(request: Request) {
    try {
        const authz = await requireUserId();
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
            }
        });

        const oficio = await prisma.oficio.findUnique({
            where: { id: oficioId },
            include: { owner: { select: { email: true } } }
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
        const session = await auth();
        
        if (!session?.user?.email) {
            return NextResponse.json({ error: "No autorizado" }, { status: 401 });
        }

        const prisma = getPrisma();
        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { id: true },
        });
        
        if (!user) {
             return NextResponse.json({ error: "Usuario no encontrado" }, { status: 401 });
        }
        const userId = user.id;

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
            if (oficioIdParam) {
                // Filter by specific oficio (and ensure ownership)
                whereClause = {
                    oficioId: parseInt(oficioIdParam),
                    oficio: { ownerId: userId }
                };
            } else {
                // Find requests for ALL oficios owned by this user
                const userOficios = await prisma.oficio.findMany({
                    where: { ownerId: userId },
                    select: { id: true }
                });
                const oficioIds = userOficios.map((o: { id: number }) => o.id);
                whereClause = { oficioId: { in: oficioIds } };
            }
        } else {
            // Default to client requests
            whereClause = { clientId: userId };
        }

        if (statusParam && allowedStatus.includes(statusParam)) {
            whereClause.status = statusParam;
        }

        const requests = await prisma.serviceRequest.findMany({
            where: whereClause,
            include: {
                oficio: { select: { titulo: true, ownerId: true } },
                client: { select: { name: true, email: true } }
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
