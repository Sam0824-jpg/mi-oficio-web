import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { headers } from "next/headers";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "SECRETO_DE_FALLBACK";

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

    if (!oficioId || !ratingService || !ratingPrice || !ratingQuality) {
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
        oficioId,
        authorId: userId,
        rating: overallRating,
        ratingService,
        ratingPrice,
        ratingQuality,
        comentario
      }
    });

    // Recalcular el promedio general del oficio
    const allReviews = await prisma.review.findMany({
        where: { oficioId }
    });

    const totalRating = allReviews.reduce((sum: number, r: { rating: number }) => sum + r.rating, 0);
    const newAvgRating = totalRating / allReviews.length;

    const totalRatingPrice = allReviews.reduce((sum: number, r: { ratingPrice: number }) => sum + r.ratingPrice, 0);
    const newAvgRatingPrice = totalRatingPrice / allReviews.length;

    // Actualizar el oficio con el nuevo promedio
    await prisma.oficio.update({
        where: { id: oficioId },
        data: { 
            avgRating: newAvgRating,
            avgRatingPrice: newAvgRatingPrice
        }
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    console.error("Error creating review:", error);
    return NextResponse.json({ error: "Error al crear la reseña" }, { status: 500 });
  }
}
