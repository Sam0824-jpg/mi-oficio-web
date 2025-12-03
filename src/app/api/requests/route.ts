import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { headers } from "next/headers";
import jwt from "jsonwebtoken";

const SECRET_KEY = process.env.JWT_SECRET || "secreto_super_seguro";

export async function POST(request: Request) {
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
        const { oficioId, description } = body;

        if (!oficioId || !description) {
            return NextResponse.json({ error: "Faltan datos" }, { status: 400 });
        }

        const prisma = getPrisma();
        
        const newRequest = await prisma.serviceRequest.create({
            data: {
                clientId: decoded.userId,
                oficioId: parseInt(oficioId),
                description,
                status: "PENDING"
            }
        });

        return NextResponse.json(newRequest);

    } catch (error) {
        console.error("Error creating request:", error);
        return NextResponse.json({ error: "Error al crear solicitud" }, { status: 500 });
    }
}

export async function GET(request: Request) {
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

        const prisma = getPrisma();
        const { searchParams } = new URL(request.url);
        const role = searchParams.get("role"); // 'client' or 'owner'

        let whereClause = {};
        if (role === 'owner') {
            // Find requests for oficios owned by this user
            const userOficios = await prisma.oficio.findMany({
                where: { ownerId: decoded.userId },
                select: { id: true }
            });
            const oficioIds = userOficios.map(o => o.id);
            whereClause = { oficioId: { in: oficioIds } };
        } else {
            // Default to client requests
            whereClause = { clientId: decoded.userId };
        }

        const requests = await prisma.serviceRequest.findMany({
            where: whereClause,
            include: {
                oficio: { select: { titulo: true } },
                client: { select: { name: true, email: true } }
            },
            orderBy: { createdAt: 'desc' }
        });

        return NextResponse.json(requests);

    } catch (error) {
        console.error("Error fetching requests:", error);
        return NextResponse.json({ error: "Error al obtener solicitudes" }, { status: 500 });
    }
}
