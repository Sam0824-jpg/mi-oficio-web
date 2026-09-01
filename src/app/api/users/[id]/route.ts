import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = parseInt(id);

    if (isNaN(userId) || userId <= 0) {
      return NextResponse.json(
        { error: "ID de usuario inválido." },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    const url = new URL(req.url);
    const oficioIdParam = url.searchParams.get("oficioId");
    const requestedOficioId = oficioIdParam ? parseInt(oficioIdParam, 10) : NaN;

    const oficioSelect = {
      id: true,
      titulo: true,
      descripcion: true,
      logo: true,
      telefono: true,
      direccionText: true,
      googleMapsUrl: true,
      facebook: true,
      instagram: true,
      whatsapp: true,
      servicioDomicilio: true,
      latitud: true,
      longitud: true,
      paymentMethods: true,
      reviewsVisible: true,
      showContact: true,
      showLocation: true,
      showSchedule: true,
      showSocial: true,
      showGallery: true,
      showCatalog: true,
      showOwnerName: true,
      verified: true,
      avgRating: true,
      schedule: true,
      categories: { select: { name: true, slug: true } },
      catalog: { select: { id: true, name: true } },
      fotos: {
        select: { id: true, url: true, category: true },
        take: 40,
        orderBy: { id: "desc" as const },
      },
      _count: { select: { reviews: true } },
      reviews: {
        select: {
          id: true,
          rating: true,
          ratingService: true,
          ratingPrice: true,
          ratingQuality: true,
          comentario: true,
          createdAt: true,
          author: { select: { name: true } },
        },
        orderBy: {
          createdAt: "desc" as const,
        },
        take: 20,
      },
    } as const;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        // El email no se selecciona: este endpoint es público y no lo devuelve.
        role: true,
        createdAt: true,
        oficios: {
          ...(Number.isFinite(requestedOficioId)
            ? { where: { id: requestedOficioId } }
            : {}),
          take: 1,
          select: oficioSelect,
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let oficio: any = user.oficios[0] ? { ...user.oficios[0] } : null;
    if (!oficio && Number.isFinite(requestedOficioId)) {
      const fallback = await prisma.oficio.findFirst({
        where: { ownerId: user.id },
        select: oficioSelect,
      });
      if (fallback) oficio = { ...fallback };
    }

    // Obtener contadores si existe el oficio
    if (oficio) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const followersCount = await (prisma as any).follow.count({
            where: { oficioId: oficio.id }
        });
        oficio._count = {
            followers: followersCount,
            reviews: oficio._count?.reviews ?? 0,
        };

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

    // Get user subscription plan to determine if reviews are allowed
   const subscriptions = await prisma.subscription.findMany({
        where: { userId: user.id },
        select: { planType: true, status: true, currentPeriodEnd: true },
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
        // Email solo se incluye si el requester es el mismo usuario — aqui es público, no lo exponemos
        role: user.role,
        createdAt: user.createdAt,
      },
      oficio: oficio,
      canReceiveReviews,
      enableServiceRequest: [
          'PROFESSIONAL_BASIC', 
          'PROFESSIONAL_PREMIUM'
      ].includes(activePlan),
    });

  } catch (error) {
    console.error("Error GET /api/users/[id]:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 }
    );
  }
}
