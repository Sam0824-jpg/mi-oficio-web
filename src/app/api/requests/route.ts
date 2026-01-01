import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

const SECRET_KEY = process.env.JWT_SECRET || "secreto_super_seguro";

export async function POST(request: Request) {
    try {
        const session = await auth();
        
        if (!session?.user?.email) {
            return NextResponse.json({ error: "No autorizado" }, { status: 401 });
        }

        // Get user ID from DB to be safe (or use session.user.id if available and trusted)
        const prisma = getPrisma();
        const user = await prisma.user.findUnique({ where: { email: session.user.email } });
        
        if (!user) {
             return NextResponse.json({ error: "Usuario no encontrado" }, { status: 401 });
        }
        
        const userId = user.id;

        const body = await request.json();
        const { oficioId, description } = body;

        if (!oficioId || !description) {
            return NextResponse.json({ error: "Faltan datos" }, { status: 400 });
        }

        // prisma is already defined above
        
        const newRequest = await prisma.serviceRequest.create({
            data: {
                clientId: userId,
                oficioId: parseInt(oficioId),
                description,
                status: "PENDING"
            }
        });

        // Fetch professional's email to send notification
        const oficio = await prisma.oficio.findUnique({
            where: { id: parseInt(oficioId) },
            include: { owner: { select: { email: true } } }
        });

        if (oficio?.owner?.email) {
            const { sendServiceRequestEmail } = await import("@/lib/email");
            await sendServiceRequestEmail(
                oficio.owner.email,
                user.name || "Un cliente",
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
        const user = await prisma.user.findUnique({ where: { email: session.user.email } });
        
        if (!user) {
             return NextResponse.json({ error: "Usuario no encontrado" }, { status: 401 });
        }
        const userId = user.id;

        const { searchParams } = new URL(request.url);
        const role = searchParams.get("role"); // 'client' or 'owner'

        const oficioIdParam = searchParams.get("oficioId");
        
        console.log(`API/Requests GET: Role=${role}, OficioId=${oficioIdParam}, User=${user.email} (${userId})`);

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
                console.log(`API/Requests: Found Owned Oficios: ${oficioIds.join(', ')}`);
                whereClause = { oficioId: { in: oficioIds } };
            }
        } else {
            // Default to client requests
            whereClause = { clientId: userId };
        }

        const requests = await prisma.serviceRequest.findMany({
            where: whereClause,
            include: {
                oficio: { select: { titulo: true, ownerId: true } },
                client: { select: { name: true, email: true } }
            },
            orderBy: { createdAt: 'desc' }
        });
        
        console.log(`API/Requests: Found ${requests.length} requests for query:`, JSON.stringify(whereClause));

        return NextResponse.json(requests);

    } catch (error) {
        console.error("Error fetching requests:", error);
        return NextResponse.json({ error: "Error al obtener solicitudes" }, { status: 500 });
    }
}
