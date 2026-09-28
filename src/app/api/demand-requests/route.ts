import { NextResponse } from "next/server";
import { requireUserId, requireVerifiedUser } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { parseBody } from "@/lib/parse-body";
import { createDemandBody } from "@/lib/schemas";
import { isCloudinaryUrl } from "@/lib/media";
import { clampLimit } from "@/lib/cursor";
import { VERIFIED_OWNER_WHERE } from "@/lib/public-listing";

// POST /api/demand-requests — Crear solicitud de demanda
export async function POST(req: Request) {
  try {
    const authz = await requireVerifiedUser();
    if (!authz.ok) return authz.response;

    const parsed = parseBody(createDemandBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { description, imageUrl, scope, localidades, estado, pais, categoryIds } = parsed.data;

    if (imageUrl && !isCloudinaryUrl(imageUrl)) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    const prisma = getPrisma();
    const demandScope = scope || "localidad";

    const demandRequest = await prisma.demandRequest.create({
      data: {
        clientId: authz.userId,
        description,
        imageUrl: imageUrl || null,
        scope: demandScope,
        localidades: JSON.stringify(localidades || []),
        estado: estado || null,
        pais: pais || "México",
        categoryIds: JSON.stringify(categoryIds),
      },
      select: { id: true },
    });

    const categoryWhere = {
      categories: {
        some: {
          slug: { in: categoryIds },
        },
      },
    };
    const locationWhere =
      demandScope === "localidad" && Array.isArray(localidades) && localidades.length > 0
        ? {
            AND: [
              { localidad: { not: null } },
              { localidad: { not: "" } },
              {
                OR: localidades.map((loc) => ({
                  localidad: { contains: loc, mode: "insensitive" as const },
                })),
              },
            ],
          }
        : demandScope === "estado" && estado
          ? {
              AND: [
                { estado: { not: null } },
                { estado: { not: "" } },
                { estado: { contains: estado, mode: "insensitive" as const } },
              ],
            }
          : null;

    const NOTIFY_CAP = 200;
    const candidates = await prisma.oficio.findMany({
      where: locationWhere
        ? { AND: [categoryWhere, locationWhere, VERIFIED_OWNER_WHERE] }
        : { AND: [categoryWhere, VERIFIED_OWNER_WHERE] },
      select: { id: true, ownerId: true, titulo: true, localidad: true, estado: true },
      take: NOTIFY_CAP,
      orderBy: { id: "desc" },
    });

    const normalizeText = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

    let targetOficios = candidates;

    if (demandScope === "localidad" && Array.isArray(localidades) && localidades.length > 0) {
      const locNorms = localidades.map((l) => normalizeText(l));
      targetOficios = candidates.filter((o) => {
        const oLoc = normalizeText(o.localidad || "");
        return locNorms.some((ln) => ln && (oLoc.includes(ln) || ln.includes(oLoc)));
      });
    } else if (demandScope === "estado" && estado) {
      const estNorm = normalizeText(estado);
      targetOficios = candidates.filter((o) => {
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
            message: `Un cliente busca: "${description.slice(0, 100)}${description.length > 100 ? "..." : ""}"`,
            type: "DEMAND_REQUEST",
            link: `/notifications?demandRequestId=${demandRequest.id}&oficioId=${oficio.id}`,
          },
        });
      })
    );

    return NextResponse.json({ demandRequest, notified: targetOficios.length });
  } catch (error) {
    console.error("Error creating demand request:", error);
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}

// GET /api/demand-requests — Mis solicitudes activas (cliente)
export async function GET(req: Request) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;

    const prisma = getPrisma();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "OPEN";
    const limit = clampLimit(searchParams.get("limit"), 80, 200);

    const requests = await prisma.demandRequest.findMany({
      where: { clientId: authz.userId, status },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        description: true,
        imageUrl: true,
        scope: true,
        status: true,
        createdAt: true,
        responses: {
          where: { status: "ACCEPTED" },
          select: {
            id: true,
            status: true,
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
  } catch (error) {
    console.error("Error listing demand requests:", error);
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}
