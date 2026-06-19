import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.email) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: { oficios: { select: { id: true } } },
    });
    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

    const { id } = await params;
    const requestId = parseInt(id);

    const { searchParams } = new URL(req.url);
    const oficioIdStr = searchParams.get("oficioId");
    if (!oficioIdStr) return NextResponse.json({ error: "oficioId is required" }, { status: 400 });
    const oficioId = parseInt(oficioIdStr);

    const ownsOficio = user.oficios.some((o) => o.id === oficioId);
    if (!ownsOficio) return NextResponse.json({ error: "No tienes permiso" }, { status: 403 });

    const response = await prisma.demandResponse.findUnique({
      where: { requestId_oficioId: { requestId, oficioId } },
      select: { status: true },
    });

    if (!response) {
      return NextResponse.json({ status: "PENDING" });
    }

    return NextResponse.json({ status: response.status });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
