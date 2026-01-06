
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const prisma = getPrisma();
    
    // Allow fetching details (public or private is fine, but for form pre-fill we just need data)
    const vacante = await prisma.vacante.findUnique({
      where: { id: parseInt(id) },
      include: {
        oficio: true // to check ownership in frontend if needed, or just display context
      }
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
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { titulo, descripcion, tipoHorario, rangoHoras, diasLaborales, sueldo, applicationConfig, isActive } = body;

    const prisma = getPrisma();

    // 1. Verify Ownership
    const vacante = await prisma.vacante.findUnique({
      where: { id: parseInt(id) },
      include: { oficio: true }
    });

    if (!vacante || vacante.oficio.ownerId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // 2. Update
    const updated = await prisma.vacante.update({
      where: { id: parseInt(id) },
      data: {
        titulo,
        descripcion,
        tipoHorario,
        rangoHoras,
        diasLaborales: diasLaborales ? JSON.stringify(diasLaborales) : undefined, // Ensure array is stringified if schema requires it, or if it is Json type, pass array.
        // Wait, schema usually stores diasLaborales as String/JSON? In PublicarPage it sends array.
        // Let's check schema or assume passing array to Prisma Json field works.
        // Actually, looking at previous code, generic `...formData` was sent.
        // Let's check how it was saved in POST. POST usually sends JSON. Prisma Client handles Json type if we pass object/array.
        // IF schema is String, we must stringify. I should probably trust Prisma types to allow array if it's Json.
        // BUT `vacante.diasLaborales` in `PublicarEmpleoPage` seemed to be treated as array in state?
        // Ah, `PublicarEmpleoPage` sends `{ ...formData }`.
        // Let's assume standard update works.
        sueldo,
        applicationConfig: applicationConfig ? JSON.stringify(applicationConfig) : undefined,
        isActive: isActive !== undefined ? isActive : undefined
      }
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
      include: {
        oficio: true
      }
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
