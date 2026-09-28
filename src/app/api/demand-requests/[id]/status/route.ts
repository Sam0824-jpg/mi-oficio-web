import { NextResponse } from "next/server";
import { requireUserId, requireOficioOwner } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

function demandLocationLabel(req: {
  scope: string;
  localidades: string;
  estado: string | null;
  pais: string | null;
}): string {
  if (req.scope === "estado") return req.estado || "";
  if (req.scope === "pais") return req.pais || "México";
  try {
    const locs = JSON.parse(req.localidades);
    if (Array.isArray(locs)) {
      return locs.filter((l) => typeof l === "string" && l.trim()).join(", ");
    }
  } catch {
    // JSON inválido: sin etiqueta extra
  }
  return "";
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;

    const { id } = await params;
    const requestId = parseInt(id, 10);
    if (!Number.isFinite(requestId)) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const oficioId = parseInt(searchParams.get("oficioId") || "", 10);
    if (!Number.isFinite(oficioId)) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    const owner = await requireOficioOwner(oficioId, authz.userId);
    if (!owner.ok) return NextResponse.json({ error: "No tienes permiso" }, { status: 403 });

    const prisma = getPrisma();

    const demandRequest = await prisma.demandRequest.findUnique({
      where: { id: requestId },
      select: { scope: true, localidades: true, estado: true, pais: true },
    });
    if (!demandRequest) {
      return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });
    }

    const response = await prisma.demandResponse.findUnique({
      where: { requestId_oficioId: { requestId, oficioId } },
      select: { status: true },
    });

    return NextResponse.json({
      status: response?.status ?? "PENDING",
      scope: demandRequest.scope,
      locationLabel: demandLocationLabel(demandRequest),
    });
  } catch (error) {
    console.error("Error fetching demand status:", error);
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}
