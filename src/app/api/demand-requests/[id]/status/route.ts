import { NextResponse } from "next/server";
import { requireUserId, requireOficioOwner } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";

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

    const response = await prisma.demandResponse.findUnique({
      where: { requestId_oficioId: { requestId, oficioId } },
      select: { status: true },
    });

    if (!response) {
      return NextResponse.json({ status: "PENDING" });
    }

    return NextResponse.json({ status: response.status });
  } catch (error) {
    console.error("Error fetching demand status:", error);
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}
