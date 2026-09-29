import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { checkRequestLimit, getClientIp } from "@/lib/rate-limit";
import { coarseCoords, mapsHrefFromCoords, publicLocation } from "@/lib/oficio-visibility";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // IDs enteros secuenciales y endpoint público: sin techo esto es un
    // directorio completo de profesionales (teléfono, WhatsApp, domicilio).
    const ip = getClientIp(req);
    const perMinute = await checkRequestLimit(`users-id:${ip}`, 30, 60 * 1000);
    const perHour = await checkRequestLimit(`users-id-hour:${ip}`, 200, 60 * 60 * 1000);
    if (!perMinute.success || !perHour.success) {
      const retryAfter = Math.max(perMinute.retryAfterSeconds ?? 0, perHour.retryAfterSeconds ?? 0);
      return NextResponse.json(
        { error: "Demasiadas solicitudes. Intenta de nuevo en un momento." },
        { status: 429, headers: { "Retry-After": String(retryAfter || 60) } },
      );
    }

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
      // Solo la sección Precios/Menú del perfil: los artículos de Mercadito
      // viven en la misma tabla con isProduct = true y tienen su propia pantalla.
      catalog: {
        where: { isProduct: false },
        select: { id: true, name: true, price: true, description: true, imageUrl: true },
        orderBy: { id: "asc" as const },
      },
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
        emailVerified: true,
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

    const viewerId = await getCurrentUserId();
    if (!user.emailVerified && viewerId !== user.id) {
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
            oficio.telefono = null;
            oficio.whatsapp = null;
        }
        // Incluye googleMapsUrl, que antes se escapaba del filtro y apunta
        // exactamente al mismo lugar que las coordenadas.
        const published = publicLocation(oficio);
        if (viewerId) {
            Object.assign(oficio, published);
        } else {
            const approx = coarseCoords(published);
            Object.assign(oficio, {
                ...published,
                ...approx,
                googleMapsUrl: mapsHrefFromCoords(approx),
            });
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
