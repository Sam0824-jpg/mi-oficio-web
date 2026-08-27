import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { getCurrentUserId } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const prisma = getPrisma();
    const userId = await getCurrentUserId();
    
    const { searchParams: sp } = new URL(req.url);
    const scope = sp.get('scope') || 'localidad';
    const localidad = sp.get('localidad') || '';
    const estado = sp.get('estado') || '';
    const localidadesParam = sp.get('localidades') || '';
    const localidades = localidadesParam
      ? localidadesParam.split(',').map(l => l.trim()).filter(Boolean)
      : localidad ? [localidad] : [];

    // Build location filter
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const locationWhere: any = {};
    if (scope === 'localidad' && localidades.length > 0) {
      locationWhere.OR = localidades.map(loc => ({
        localidad: { contains: loc, mode: 'insensitive' }
      }));
    } else if (scope === 'estado' && estado) {
      locationWhere.estado = { contains: estado, mode: 'insensitive' };
    }
    // scope === 'pais': no geo filter

    const items = await prisma.catalogItem.findMany({
      where: {
        oficio: {
          categories: {
            some: {
              slug: { in: ["mi-mercadito", "mercado"] }
            }
          },
          ...locationWhere
        }
      },
      include: {
        oficio: {
          select: {
            id: true,
            titulo: true,
            telefono: true,
            direccionText: true,
            localidad: true,
            estado: true,
            pais: true,
            latitud: true,
            longitud: true,
            avgRating: true,
              owner: {
                select: {
                    id: true,
                    name: true,
                    // El email no se expone: este feed es público.
                    // La comprobación de propiedad en el cliente usa el id.
                    image: true,
                    subscriptions: true // Fetch subs
                }
            }
          }
        },
        savedBy: {
            where: { userId: userId ?? -1 },
            select: { userId: true }
        }
      },
      // Remove DB sorting
    });


    // --- ID BOOST LOGIC (PREMIUM PRIORITY) ---
    // Since we lack 'createdAt' on CatalogItem, we use ID as proxy for time.
    // PREMIUM: +50 ID Boost (Stay on top for ~50 new items)
    // BASIC: +15 ID Boost
    const now = new Date();
    const boostedItems = items.map(item => {
        let boost = 0;
        
        // Check Owner's Plan
        // @ts-ignore
        const subs = item.oficio.owner.subscriptions || [];
        // FIX A: Verificar currentPeriodEnd para no dar boost a subs vencidas
        const activeSub = subs.find((s: any) =>
            (s.status === 'active' || s.status === 'trialing') &&
            (!s.currentPeriodEnd || new Date(s.currentPeriodEnd) > now)
        );
        const plan = activeSub ? activeSub.planType : 'PROFESSIONAL_FREE';

        // Check for Mercadito Plans OR Professional Plans
        if (plan === 'MERCADITO_PLUS' || plan === 'MERCADITO_PREMIUM') boost = 50; // MERCADITO_PREMIUM deprecated
        else if (plan === 'PROFESSIONAL_PREMIUM' || plan === 'PROFESSIONAL_BASIC') boost = 15;

        return {
            ...item,
            boostedScore: item.id + boost
        };
    });

    // Sort by Boosted Score Descending
    boostedItems.sort((a, b) => b.boostedScore - a.boostedScore);

    return NextResponse.json(boostedItems);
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
            subscriptions: true,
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

    // @ts-ignore
    let plan = getUserActivePlan(user); // user is verified to be OWNER and has oficios

    // FIX: If user is verified as Mercadito (hasTrade) but has no subscription (defaults to PROFESSIONAL_FREE),
    // treat them as MERCADITO_FREE so they get the correct limits (maxProducts: 5 instead of 0).
    // @ts-ignore
    if (plan === 'PROFESSIONAL_FREE' && hasTrade) {
        // @ts-ignore
        plan = 'MERCADITO_FREE';
    }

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

    // --- IMAGES PER POST LIMIT CHECK ---
    const maxImages = (features as any).imagesPerPost ?? 10;
    const hasExcessImages = itemsToCreate.some((item: any) => 
        (item.images && item.images.length > maxImages)
    );
    if (hasExcessImages) {
        return NextResponse.json({
            error: `Tu plan solo permite ${maxImages} imágenes por publicación.`
        }, { status: 403 });
    }

    // --- WEEKLY POST LIMIT CHECK ---
    const maxPostsPerWeek = (features as any).maxPostsPerWeek ?? 999;
    if (maxPostsPerWeek < 999) { // Optimization: Don't check if unlimited
        // Calendar Week Reset (Monday, Mexico City Time UTC-6)
        const now = new Date();
        const MEXICO_OFFSET = 6 * 60 * 60 * 1000; // 6 hours
        const nowMexico = new Date(now.getTime() - MEXICO_OFFSET);
        
        const day = nowMexico.getUTCDay(); // 0 (Sun) - 6 (Sat)
        const diff = day === 0 ? 6 : day - 1; 

        // Start of Week in Mexico Time (Epoch)
        const startOfWeekMexico = new Date(nowMexico);
        startOfWeekMexico.setUTCDate(nowMexico.getUTCDate() - diff);
        startOfWeekMexico.setUTCHours(0, 0, 0, 0);

        // Convert back to UTC for DB Query
        const startOfWeek = new Date(startOfWeekMexico.getTime() + MEXICO_OFFSET);
        
        const recentItems = await prisma.catalogItem.findMany({
            where: {
                oficioId: oficio.id,
                createdAt: { gte: startOfWeek }
            },
            select: { batchId: true, id: true, createdAt: true }
        });

        // Count "Publications" (Unique Batches + Singles)
        const uniqueBatches = new Set(recentItems.filter(i => i.batchId).map(i => i.batchId));
        const singles = recentItems.filter(i => !i.batchId).length;
        const postsThisWeek = uniqueBatches.size + singles;

        if (postsThisWeek >= maxPostsPerWeek) {
            return NextResponse.json({
                error: `Has alcanzado el límite de ${maxPostsPerWeek} publicación(es) por semana de tu plan.`
            }, { status: 403 });
        }
    }
    // ---------------------------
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
                imageUrl: (item.images && item.images.length > 0) ? item.images[0] : (item.imageUrl || null),
                images: item.images || [],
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
