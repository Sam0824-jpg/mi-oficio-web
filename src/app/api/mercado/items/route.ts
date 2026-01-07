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
            latitud: true,
            longitud: true,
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
    // Support both single item (legacy/simple) and multiple items array
    const { items, oficioId } = body; 
    
    // Normalize to array
    const itemsToCreate = items ? items : [body];
    
    if (itemsToCreate.length === 0) {
        return NextResponse.json({ error: "No se enviaron artículos" }, { status: 400 });
    }

    // Use oficioId from body (if multiple) or first item (if single fallback)
    const targetOficioId = oficioId || itemsToCreate[0].oficioId;

    if (!targetOficioId) {
        return NextResponse.json({ error: "Oficio Id requerido" }, { status: 400 });
    }

    const prisma = getPrisma();

    // 1. Get User and verify ownership of the selected oficio
    const user = await prisma.user.findUnique({
        where: { email: session.user.email },
        include: {
            oficios: {
                where: { id: parseInt(String(targetOficioId)) }, // Only fetch the selected one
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

    // --- PRODUCT LIMIT CHECK ---
    const { getUserActivePlan, getSubscriptionFeatures } = await import("@/lib/permissions");
    const plan = getUserActivePlan(user); // user is verified to be OWNER and has oficios
    const features = getSubscriptionFeatures(plan);
    // Casting to any to avoid type error if interface not yet updated (though we just updated the object)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const maxProducts = (features as any).maxProducts ?? 5; 

    const currentCount = await prisma.catalogItem.count({
        where: { 
            oficioId: oficio.id,
            isProduct: true
        }
    });

    if (currentCount + itemsToCreate.length > maxProducts) {
        return NextResponse.json({ 
            error: `Has alcanzado el límite de ${maxProducts} productos de tu plan. Actualiza a Premium para ilimitados.` 
        }, { status: 403 });
    }
    // ---------------------------

    // 3. Create Items
    // If multiple, generate a batchId
    const batchId = itemsToCreate.length > 1 ? crypto.randomUUID() : null;

    // Use transaction to ensure all are created
    // @ts-ignore
    const created = await prisma.$transaction(itemsToCreate.map((item: any) => {
        return prisma.catalogItem.create({
            data: {
                oficioId: oficio.id,
                name: item.name,
                description: item.description || "",
                brand: item.brand || null,
                // @ts-ignore
                price: item.price ? parseFloat(item.price) : null,
                imageUrl: item.imageUrl,
                condition: item.condition,
                isProduct: true,
                status: "AVAILABLE",
                batchId: batchId
            }
        });
    }));

    return NextResponse.json(created);

  } catch (error) {
    console.error("Error creating market item(s):", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
