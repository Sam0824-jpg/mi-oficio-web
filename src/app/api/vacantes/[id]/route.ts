
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";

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

    // 3. Delete (or deactivate)
    // Deleting might fail if there are foreign keys (applications).
    // Usually, we want to cascade delete applications or keep them?
    // If CASCADE is set in schema, delete works. If not, we might fail.
    // Let's assume schema handles cascading or we must delete manually.
    // Safe approach: Delete applications first or use transaction.
    // For now, let's try delete and assume Prisma schema has `onDelete: Cascade` for relations if set up correctly.
    // If not, we can catch the error.
    
    await prisma.jobApplication.deleteMany({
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
