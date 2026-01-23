import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await params;
    const oficioId = parseInt(id);
    const { name } = await req.json();

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
        return NextResponse.json({ error: "Nombre inválido" }, { status: 400 });
    }

    const prisma = getPrisma();

    // Verify ownership
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    const oficio = await prisma.oficio.findUnique({
      where: { id: oficioId }
    });

    if (!oficio || !user || oficio.ownerId !== user.id) {
      return NextResponse.json({ error: "No tienes permiso" }, { status: 403 });
    }

    // --- CHECK LIMIT ---
    // Dynamic import to avoid build errors if permissions uses client logic (though it shouldn't)
    const { getUserActivePlan, getSubscriptionFeatures } = await import("@/lib/permissions");
    const plan = getUserActivePlan(user);
    const features = getSubscriptionFeatures(plan);
    const maxProducts = features.maxProducts;

    const currentCount = await prisma.catalogItem.count({
        where: { oficioId }
    });

    if (currentCount >= maxProducts) {
        return NextResponse.json({ 
            error: `Has alcanzado el límite de ${maxProducts} productos/servicios destacados.`
        }, { status: 403 });
    }
    // -------------------

    const newItem = await prisma.catalogItem.create({
      data: {
        oficioId,
        name: name.trim(),
        price: 0,
        isProduct: false // Default to service/generic
      }
    });

    return NextResponse.json(newItem);

  } catch (error) {
    console.error("Error creating keyword:", error);
    // @ts-ignore
    return NextResponse.json({ error: `Error interno: ${error.message || error}` }, { status: 500 });
  }
}

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
  ) {
    try {
      const session = await auth();
      if (!session?.user?.email) {
        return NextResponse.json({ error: "No autorizado" }, { status: 401 });
      }
  
      const { id } = await params;
      const oficioId = parseInt(id);
      
      const { searchParams } = new URL(req.url);
      const itemId = searchParams.get("itemId");
  
      if (!itemId) {
          return NextResponse.json({ error: "Item ID requerido" }, { status: 400 });
      }
  
      const prisma = getPrisma();
  
      // Verify ownership
      const user = await prisma.user.findUnique({
        where: { email: session.user.email },
      });
  
      const oficio = await prisma.oficio.findUnique({
        where: { id: oficioId }
      });
  
      if (!oficio || !user || oficio.ownerId !== user.id) {
        return NextResponse.json({ error: "No tienes permiso" }, { status: 403 });
      }
  
      // Verify item belongs to oficio
      const item = await prisma.catalogItem.findUnique({
          where: { id: parseInt(itemId) }
      });

      if (!item || item.oficioId !== oficioId) {
          return NextResponse.json({ error: "Item no encontrado o no pertenece al oficio" }, { status: 404 });
      }

      await prisma.catalogItem.delete({
        where: { id: parseInt(itemId) }
      });
  
      return NextResponse.json({ success: true });
  
    } catch (error) {
      console.error("Error deleting keyword:", error);
      return NextResponse.json({ error: "Error interno" }, { status: 500 });
    }
  }
