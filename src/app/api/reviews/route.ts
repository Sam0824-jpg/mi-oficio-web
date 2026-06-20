import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { getCurrentUserId } = await import("@/lib/auth");
    const userId = await getCurrentUserId();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { 
        oficioId, 
        ratingService, 
        ratingPrice, 
        ratingQuality, 
        comentario 
    } = body;

    const parsedOficioId = parseInt(String(oficioId));
    if (!oficioId || isNaN(parsedOficioId) || parsedOficioId <= 0) {
      return NextResponse.json({ error: "oficioId inválido" }, { status: 400 });
    }
    if (!ratingService || !ratingPrice || !ratingQuality) {
      return NextResponse.json({ error: "Faltan campos obligatorios" }, { status: 400 });
    }

    // Calcular promedio general de esta reseña
    const overallRating = Math.round((ratingService + ratingPrice + ratingQuality) / 3);

    const prisma = getPrisma();
    
    // Check if the oficio owner has permission to receive reviews
    const targetOficio = await prisma.oficio.findUnique({
        where: { id: oficioId },
        include: { owner: { include: { subscriptions: true } } }
    });

    if (!targetOficio) {
        return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    const { getUserActivePlan, getSubscriptionFeatures } = await import("@/lib/permissions");
    const plan = getUserActivePlan(targetOficio.owner);
    const features = getSubscriptionFeatures(plan);

    if (!features.canReceiveReviews) {
        return NextResponse.json({ 
            error: "Este perfil no puede recibir reseñas debido a su plan de suscripción." 
        }, { status: 403 });
    }

    // Crear la reseña
    const review = await prisma.review.create({
      data: {
        oficioId: parsedOficioId,
        authorId: userId,
        rating: overallRating,
        ratingService,
        ratingPrice,
        ratingQuality,
        comentario
      }
    });

    // Recalcular los promedios del oficio
    const allReviews = await prisma.review.findMany({
        where: { oficioId: parsedOficioId }
    });
    const count = allReviews.length;

    const newAvgRating   = allReviews.reduce((s, r) => s + r.rating, 0) / count;
    const newAvgPrice    = allReviews.reduce((s, r) => s + r.ratingPrice, 0) / count;
    const newAvgQuality  = allReviews.reduce((s, r) => s + r.ratingQuality, 0) / count;

    // Actualizar el oficio con TODOS los promedios
    await prisma.oficio.update({
        where: { id: parsedOficioId },
        data: { 
            avgRating: newAvgRating,
            avgRatingPrice: newAvgPrice,
            avgRatingQuality: newAvgQuality,
        }
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    console.error("Error creating review:", error);
    return NextResponse.json({ error: "Error al crear la reseña" }, { status: 500 });
  }
}
