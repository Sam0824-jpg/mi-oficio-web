import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { getUserActivePlan, getSubscriptionFeatures } from "@/lib/permissions";
import { parseBody } from "@/lib/parse-body";
import { createReviewBody } from "@/lib/schemas";

export async function POST(req: Request) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;
    const { userId } = authz;

    const parsed = parseBody(createReviewBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { oficioId, ratingService, ratingPrice, ratingQuality, comentario } = parsed.data;

    const overallRating = Math.round((ratingService + ratingPrice + ratingQuality) / 3);

    const prisma = getPrisma();
    
    const targetOficio = await prisma.oficio.findUnique({
        where: { id: oficioId },
        select: {
          id: true,
          owner: {
            select: {
              subscriptions: {
                select: { planType: true, status: true, currentPeriodEnd: true },
              },
            },
          },
        },
    });

    if (!targetOficio) {
        return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    const plan = getUserActivePlan(targetOficio.owner);
    const features = getSubscriptionFeatures(plan);

    if (!features.canReceiveReviews) {
        return NextResponse.json({ 
            error: "Este perfil no puede recibir reseñas debido a su plan de suscripción." 
        }, { status: 403 });
    }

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

    // Recalcular los promedios del oficio
    const allReviews = await prisma.review.findMany({
        where: { oficioId }
    });
    const count = allReviews.length;

    const newAvgRating   = allReviews.reduce((s, r) => s + r.rating, 0) / count;
    const newAvgPrice    = allReviews.reduce((s, r) => s + r.ratingPrice, 0) / count;
    const newAvgQuality  = allReviews.reduce((s, r) => s + r.ratingQuality, 0) / count;

    // Actualizar el oficio con TODOS los promedios
    await prisma.oficio.update({
        where: { id: oficioId },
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
