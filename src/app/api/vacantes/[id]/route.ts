
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId, requireVerifiedUser } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { updateVacanteBody } from "@/lib/schemas";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const prisma = getPrisma();
    
    // Allow fetching details (public or private is fine, but for form pre-fill we just need data)
    const vacante = await prisma.vacante.findUnique({
      where: { id: parseInt(id) },
      select: {
        titulo: true,
        descripcion: true,
        tipoHorario: true,
        rangoHoras: true,
        diasLaborales: true,
        sueldo: true,
        applicationConfig: true,
      },
    });

    if (!vacante) {
      return NextResponse.json({ error: "Job post not found" }, { status: 404 });
    }

    return NextResponse.json(vacante);
  } catch (error) {
    console.error("Error fetching vacante:", error);
    return NextResponse.json({ error: "Error fetching job post" }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authz = await requireVerifiedUser();
    if (!authz.ok) return authz.response;

    const { id } = await params;
    const vacanteId = parseInt(id, 10);
    if (!Number.isFinite(vacanteId)) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    const parsed = parseBody(updateVacanteBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { titulo, descripcion, tipoHorario, rangoHoras, diasLaborales, sueldo, applicationConfig, isActive } = parsed.data;

    const prisma = getPrisma();

    const vacante = await prisma.vacante.findUnique({
      where: { id: vacanteId },
      select: { id: true, oficio: { select: { ownerId: true } } },
    });

    if (!vacante || vacante.oficio.ownerId !== authz.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await prisma.vacante.update({
      where: { id: vacanteId },
      data: {
        titulo,
        descripcion,
        tipoHorario,
        rangoHoras,
        diasLaborales: diasLaborales !== undefined ? JSON.stringify(diasLaborales) : undefined,
        sueldo,
        applicationConfig: applicationConfig != null ? JSON.stringify(applicationConfig) : undefined,
        isActive,
      },
      select: { id: true },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating vacante:", error);
    return NextResponse.json({ error: "Error updating job post" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const prisma = getPrisma();

    // 1. Find the vacante and check ownership via Oficio
    const vacante = await prisma.vacante.findUnique({
      where: { id: parseInt(id) },
      select: { id: true, oficio: { select: { ownerId: true } } },
    });

    if (!vacante) {
      return NextResponse.json({ error: "Job post not found" }, { status: 404 });
    }

    // 2. Verify User is the Owner of the Oficio
    if (vacante.oficio.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // 3. Delete related data (Manual Cascade)
    await prisma.jobApplication.deleteMany({
        where: { vacanteId: vacante.id }
    });

    await prisma.savedVacante.deleteMany({
        where: { vacanteId: vacante.id }
    });

    await prisma.vacante.delete({
      where: { id: vacante.id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting vacante:", error);
    return NextResponse.json({ error: "Error deleting job post" }, { status: 500 });
  }
}
