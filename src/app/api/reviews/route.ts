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
      },
      select: { id: true },
    });

    const stats = await prisma.review.aggregate({
        where: { oficioId },
        _avg: {
            rating: true,
            ratingPrice: true,
            ratingQuality: true,
        },
    });

    await prisma.oficio.update({
        where: { id: oficioId },
        data: {
            avgRating: stats._avg.rating ?? 0,
            avgRatingPrice: stats._avg.ratingPrice ?? 0,
            avgRatingQuality: stats._avg.ratingQuality ?? 0,
        },
        select: { id: true },
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    console.error("Error creating review:", error);
    return NextResponse.json({ error: "Error al crear la reseña" }, { status: 500 });
  }
}
