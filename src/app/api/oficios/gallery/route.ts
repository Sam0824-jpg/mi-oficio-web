import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { url, oficioId, category } = await req.json();
    if (!url) return NextResponse.json({ error: "URL is required" }, { status: 400 });

    const prisma = getPrisma();
    
    // Verify user exists
    const user = await prisma.user.findUnique({
        where: { email: session.user.email }
    });

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // If oficioId is provided, verify ownership of THAT specific oficio.
    // If not, try to find the "first" oficio (legacy behavior, but dangerous if multiple exist).
    // The frontend passes `oficioId` in the body (seen in OficioDashboard.tsx line 215).
    
    let targetOficioId = oficioId;

    if (!targetOficioId) {
        // Fallback for older frontends or if omitted
        const firstOficio = await prisma.oficio.findFirst({ where: { ownerId: user.id } });
        if (!firstOficio) return NextResponse.json({ error: "Oficio not found" }, { status: 404 });
        targetOficioId = firstOficio.id;
    } else {
        // Verify ownership
        const specificOficio = await prisma.oficio.findUnique({ where: { id: parseInt(targetOficioId) } });
        if (!specificOficio) return NextResponse.json({ error: "Oficio not found" }, { status: 404 });
        if (specificOficio.ownerId !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const foto = await prisma.foto.create({
      data: {
        url,
        oficioId: parseInt(targetOficioId),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        category: (category as any) || "WORK"
      } as any
    });

    return NextResponse.json(foto, { status: 201 });
  } catch (error) {
    console.error("Error adding photo:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ error: "ID is required" }, { status: 400 });

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Verify ownership
    const foto = await prisma.foto.findUnique({
      where: { id: parseInt(id) },
      include: { oficio: true }
    });

    if (!foto) return NextResponse.json({ error: "Photo not found" }, { status: 404 });
    
    // Check if the user owns the oficio that this photo belongs to
    if (foto.oficio.ownerId !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.foto.delete({ where: { id: parseInt(id) } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting photo:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
