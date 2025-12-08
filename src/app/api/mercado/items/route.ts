import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: Request) {
  try {
    const prisma = getPrisma();
    
    // Fetch all items from professionals with "Compra / Venta en general" category
    // We need to find Oficios that have this category, and then get their CatalogItems
    
    const items = await prisma.catalogItem.findMany({
      where: {
        oficio: {
          categories: {
            some: {
              name: "Compra / Venta en general"
            }
          }
        }
      },
      include: {
        oficio: {
          select: {
            titulo: true,
            telefono: true,
            direccionText: true,
            owner: {
                select: {
                    name: true,
                    email: true
                }
            }
          }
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
    const { name, description, price, imageUrl } = body;

    if (!name || !price) {
      return NextResponse.json({ error: "Nombre y precio son requeridos" }, { status: 400 });
    }

    const prisma = getPrisma();

    // 1. Get User and Oficio
    const user = await prisma.user.findUnique({
        where: { email: session.user.email },
        include: {
            oficios: {
                include: {
                    categories: true
                }
            }
        }
    });

    if (!user || user.oficios.length === 0) {
        return NextResponse.json({ error: "No tienes un perfil profesional" }, { status: 403 });
    }

    const oficio = user.oficios[0];

    // 2. Verify Trade
    const hasTrade = oficio.categories.some(cat => cat.name === "Compra / Venta en general");
    if (!hasTrade) {
        return NextResponse.json({ error: "No tienes permiso para publicar en el Mercado" }, { status: 403 });
    }

    // 3. Create Item
    const newItem = await prisma.catalogItem.create({
        data: {
            oficioId: oficio.id,
            name,
            description: description || "",
            price: parseFloat(price),
            imageUrl,
            isProduct: true // Always true for Mercado items? Or let them choose? Assuming true for "Compra/Venta"
        }
    });

    return NextResponse.json(newItem);

  } catch (error) {
    console.error("Error creating market item:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
