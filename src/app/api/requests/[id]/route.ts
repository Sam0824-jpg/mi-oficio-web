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
        const { status } = body;

        if (!status || !['ACCEPTED', 'REJECTED'].includes(status)) {
            return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
        }

        const prisma = getPrisma();
        const { id } = await params;
        const requestId = parseInt(id);

        // Verify ownership (only the professional who received it can update)
        const serviceRequest = await prisma.serviceRequest.findUnique({
            where: { id: requestId },
            include: { oficio: true }
        });

        if (!serviceRequest) {
            return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });
        }

        // Check if the user is the owner of the oficio
        if (serviceRequest.oficio.ownerId !== decoded.userId) {
            return NextResponse.json({ error: "No tienes permiso para modificar esta solicitud" }, { status: 403 });
        }

        const updatedRequest = await prisma.serviceRequest.update({
            where: { id: requestId },
            data: { status }
        });

        return NextResponse.json(updatedRequest);

    } catch (error) {
        console.error("Error updating request:", error);
        return NextResponse.json({ error: "Error al actualizar solicitud" }, { status: 500 });
    }
}
