import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { getCurrentUserId } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const prisma = getPrisma();
    const userId = await getCurrentUserId();
    
    // Fetch all items from professionals with "Compra / Venta en general" category
    // We need to find Oficios that have this category, and then get their CatalogItems
    
    const items = await prisma.catalogItem.findMany({
      where: {
        oficio: {
          categories: {
            some: {
              slug: { in: ["mi-mercadito", "mercado"] }
            }
          }
        }
      },
      include: {
        oficio: {
          select: {
            id: true,
            titulo: true,
            telefono: true,
            direccionText: true,
            owner: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    image: true
                }
            }
          }
        },
        savedBy: {
            where: { userId: userId ?? -1 },
            select: { userId: true }
        }
      },
      orderBy: {
        // We don't have createdAt on CatalogItem, so sort by ID desc as proxy for now
        id: 'desc'
      }
    });

    return NextResponse.json(items);
  } catch (error) {
    console.error("Error fetching market items:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const body = await req.json();
    const { name, description, price, imageUrl, oficioId, condition } = body;

    if (!name) {
      return NextResponse.json({ error: "El nombre es requerido" }, { status: 400 });
    }

    const prisma = getPrisma();

    // 1. Get User and verify ownership of the selected oficio
    const user = await prisma.user.findUnique({
        where: { email: session.user.email },
        include: {
            oficios: {
                where: { id: oficioId }, // Only fetch the selected one
                include: {
                    categories: true
                }
            }
        }
    });

    if (!user || user.oficios.length === 0) {
        return NextResponse.json({ error: "Perfil no válido o no autorizado" }, { status: 403 });
    }

    const oficio = user.oficios[0];

    // 2. Verify Trade
    const hasTrade = oficio.categories.some(cat => ["mi-mercadito", "mercado"].includes(cat.slug));
    if (!hasTrade) {
        return NextResponse.json({ error: "Este perfil no tiene permiso para publicar en Mercado" }, { status: 403 });
    }

    // 3. Create Item
    const newItem = await prisma.catalogItem.create({
        data: {
            oficioId: oficio.id,
            name,
            description: description || "",
            // @ts-ignore
            price: price ? parseFloat(price) : null,
            imageUrl,
            condition,
            isProduct: true,
            status: "AVAILABLE"
        }
    });

    return NextResponse.json(newItem);

  } catch (error) {
    console.error("Error creating market item:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
