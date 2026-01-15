import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = parseInt(id);

    if (isNaN(userId)) {
      return NextResponse.json(
        { error: "ID de usuario inválido." },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true, // Considerar si mostrar email es seguro/deseado
        role: true,
        createdAt: true,
        oficios: {
          include: {
            categories: true,
            catalog: true,
            fotos: true,
            reviews: {
              include: {
                author: {
                  select: {
                    name: true
                  }
                }
              },
              orderBy: {
                createdAt: 'desc'
              }
            }
          }
        }
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }

    // Estructurar la respuesta
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const url = new URL(req.url);
    const oficioIdParam = url.searchParams.get("oficioId");
    
    let oficio: any = null;
    if (user.oficios.length > 0) {
        if (oficioIdParam) {
            oficio = user.oficios.find(o => o.id === parseInt(oficioIdParam)) || user.oficios[0];
        } else {
            oficio = user.oficios[0];
        }
        
        // Clone to avoid mutation issues if any
        if (oficio) oficio = { ...oficio };
    }

    // Obtener contadores si existe el oficio
    if (oficio) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const followersCount = await (prisma as any).follow.count({
            where: { oficioId: oficio.id }
        });
        oficio._count = { followers: followersCount };

        // 3. Filtrar datos según visibilidad
        if (!oficio.showContact) {
            oficio.telefono = "Oculto por el profesional";
             // No need to hide user email here, we handle it below
        }
        if (!oficio.showLocation) {
            oficio.direccionText = "Ubicación oculta";
            oficio.latitud = null;
            oficio.longitud = null;
        }
        if (!oficio.showSchedule) {
            oficio.schedule = null;
        }
        if (!oficio.showSocial) {
            oficio.facebook = null;
            oficio.instagram = null;
        }
        if (!oficio.showGallery) {
            oficio.fotos = [];
        }
        if (!oficio.reviewsVisible) {
            oficio.reviews = [];
        }
        if (!oficio.showCatalog) { // Added logic for showCatalog
            oficio.catalog = null;
        }
    }

    let userEmail = user.email;
    if (oficio && !oficio.showContact) {
         userEmail = "Oculto por el profesional";
    }

    // Get user subscription plan to determine if reviews are allowed
   const subscriptions = await prisma.subscription.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' }
    });
    const latestSub = subscriptions[0];
    const userPlan = latestSub?.planType || null;
    
    // Import subscription features to check if plan supports reviews
    const { getSubscriptionFeatures, getUserActivePlan } = await import('@/lib/permissions');
    const activePlan = getUserActivePlan({ subscriptions });
    const features = getSubscriptionFeatures(activePlan);
    const canReceiveReviews = features.canReceiveReviews;

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: userEmail, 
        role: user.role,
        createdAt: user.createdAt,
      },
      oficio: oficio,
      canReceiveReviews, // Include this so public profile knows if reviews are allowed
      enableServiceRequest: [
          'PROFESSIONAL_BASIC', 
          'PROFESSIONAL_PREMIUM'
      ].includes(activePlan), // Strict check as requested
    });

  } catch (error) {
    console.error("Error GET /api/users/[id]:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 }
    );
  }
}
