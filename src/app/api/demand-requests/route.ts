import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";

// POST /api/demand-requests — Crear solicitud de demanda
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

    const body = await req.json();
    const { description, imageUrl, scope, localidades, estado, pais, categoryIds } = body;

    if (!description?.trim()) {
      return NextResponse.json({ error: "La descripción es requerida" }, { status: 400 });
    }
    if (!Array.isArray(categoryIds) || categoryIds.length === 0) {
      return NextResponse.json({ error: "Selecciona al menos una categoría" }, { status: 400 });
    }

    // Create the demand request
    const demandRequest = await prisma.demandRequest.create({
      data: {
        clientId: user.id,
        description: description.trim(),
        imageUrl: imageUrl || null,
        scope: scope || "localidad",
        localidades: JSON.stringify(localidades || []),
        estado: estado || null,
        pais: pais || "México",
        categoryIds: JSON.stringify(categoryIds),
      },
    });

    // Find all oficios in the selected categories
    const allCategoryOficios = await prisma.oficio.findMany({
      where: {
        categories: {
          some: {
            slug: { in: categoryIds },
          },
        },
      },
      select: { id: true, ownerId: true, titulo: true, localidad: true, estado: true },
    });

    // In-memory location filtering to properly handle accents (normalizeText)
    const normalizeText = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

    let targetOficios = allCategoryOficios;
    
    if (scope === "localidad" && Array.isArray(localidades) && localidades.length > 0) {
      const locNorms = localidades.map(l => normalizeText(l));
      targetOficios = allCategoryOficios.filter(o => {
        const oLoc = normalizeText(o.localidad || "");
        return locNorms.some(ln => oLoc.includes(ln) || ln.includes(oLoc));
      });
    } else if (scope === "estado" && estado) {
      const estNorm = normalizeText(estado);
      targetOficios = allCategoryOficios.filter(o => {
        const oEst = normalizeText(o.estado || "");
        return oEst.includes(estNorm) || estNorm.includes(oEst);
      });
    }

    if (targetOficios.length === 0) {
      return NextResponse.json({
        demandRequest,
        notified: 0,
        message: "Solicitud creada, pero no se encontraron negocios en tu área para esa categoría.",
      });
    }

    // Create a DemandResponse (PENDING) for each oficio and a notification for each owner
    await Promise.all(
      targetOficios.map(async (oficio) => {
        await prisma.demandResponse.upsert({
          where: { requestId_oficioId: { requestId: demandRequest.id, oficioId: oficio.id } },
          update: {},
          create: { requestId: demandRequest.id, oficioId: oficio.id, status: "PENDING" },
        });

        await prisma.notification.create({
          data: {
            userId: oficio.ownerId,
            title: "Nueva solicitud de cliente",
            message: `Un cliente busca: "${description.trim().slice(0, 100)}${description.length > 100 ? "..." : ""}"`,
            type: "DEMAND_REQUEST",
            link: `/notifications?demandRequestId=${demandRequest.id}&oficioId=${oficio.id}`,
          },
        });
      })
    );

    return NextResponse.json({ demandRequest, notified: targetOficios.length });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("Error creating demand request:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// GET /api/demand-requests — Mis solicitudes activas (cliente)
export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "OPEN";

    const requests = await prisma.demandRequest.findMany({
      where: { clientId: user.id, status },
      orderBy: { createdAt: "desc" },
      include: {
        responses: {
          where: { status: "ACCEPTED" },
          include: {
            oficio: {
              select: {
                id: true,
                titulo: true,
                logo: true,
                ownerId: true,
                telefono: true,
                whatsapp: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json(requests);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
