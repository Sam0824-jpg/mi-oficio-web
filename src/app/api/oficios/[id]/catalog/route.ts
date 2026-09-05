import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireOficioOwner, requireVerifiedUser } from "@/lib/auth";
import { getUserActivePlan, getSubscriptionFeatures } from "@/lib/permissions";
import { parseBody } from "@/lib/parse-body";
import { catalogItemNameBody } from "@/lib/schemas";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authz = await requireVerifiedUser();
    if (!authz.ok) return authz.response;

    const { id } = await params;
    const oficioId = parseInt(id, 10);
    if (!Number.isFinite(oficioId)) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    const parsed = parseBody(catalogItemNameBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { name } = parsed.data;

    const owner = await requireOficioOwner(oficioId, authz.userId);
    if (!owner.ok) return NextResponse.json({ error: "No tienes permiso" }, { status: 403 });

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: authz.userId },
      select: {
        subscriptions: {
          select: { planType: true, status: true, currentPeriodEnd: true },
        },
      },
    });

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

    const newItem = await prisma.catalogItem.create({
      data: {
        oficioId,
        name,
        price: 0,
        isProduct: false
      },
      select: { id: true, name: true },
    });

    return NextResponse.json(newItem);

  } catch (error) {
    console.error("Error creating keyword:", error);
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
  ) {
    try {
      const authz = await requireVerifiedUser();
      if (!authz.ok) return authz.response;

      const { id } = await params;
      const oficioId = parseInt(id, 10);
      if (!Number.isFinite(oficioId)) {
        return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
      }

      const { searchParams } = new URL(req.url);
      const itemId = parseInt(searchParams.get("itemId") || "", 10);

      if (!Number.isFinite(itemId)) {
          return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
      }

      const owner = await requireOficioOwner(oficioId, authz.userId);
      if (!owner.ok) return NextResponse.json({ error: "No tienes permiso" }, { status: 403 });

      const prisma = getPrisma();

      const item = await prisma.catalogItem.findUnique({
          where: { id: itemId },
          select: { id: true, oficioId: true },
      });

      if (!item || item.oficioId !== oficioId) {
          return NextResponse.json({ error: "Item no encontrado o no pertenece al oficio" }, { status: 404 });
      }

      await prisma.catalogItem.delete({
        where: { id: itemId }
      });

      return NextResponse.json({ success: true });

    } catch (error) {
      console.error("Error deleting keyword:", error);
      return NextResponse.json({ error: "Error interno" }, { status: 500 });
    }
  }
