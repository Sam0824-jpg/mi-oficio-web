import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireVerifiedUser } from "@/lib/auth";
import { getUserActivePlan, getSubscriptionFeatures } from "@/lib/permissions";
import { parseBody } from "@/lib/parse-body";
import { createReviewBody } from "@/lib/schemas";

export async function POST(req: Request) {
  try {
    const authz = await requireVerifiedUser();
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
          ownerId: true,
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

    if (targetOficio.ownerId === userId) {
        return NextResponse.json({ error: "No puedes reseñar tu propio oficio." }, { status: 403 });
    }

    const existingReview = await prisma.review.findFirst({
        where: { oficioId, authorId: userId },
        select: { id: true },
    });
    if (existingReview) {
        return NextResponse.json({ error: "Ya dejaste una reseña en este perfil." }, { status: 409 });
    }

    // Sin esto, N cuentas nuevas dejan N reseñas de 1 estrella sin haber
    // contratado nunca. El correo de "califica tu servicio" solo se envía
    // tras COMPLETED, así que el flujo legítimo sigue abierto.
    const completedService = await prisma.serviceRequest.findFirst({
        where: { oficioId, clientId: userId, status: "COMPLETED" },
        select: { id: true },
    });
    if (!completedService) {
        return NextResponse.json(
            { error: "Solo puedes reseñar después de completar un servicio con este profesional." },
            { status: 403 },
        );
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
    const code = typeof error === "object" && error && "code" in error
      ? (error as { code: string }).code
      : "";
    if (code === "P2002") {
      return NextResponse.json({ error: "Ya dejaste una reseña en este perfil." }, { status: 409 });
    }
    console.error("Error creating review:", error);
    return NextResponse.json({ error: "Error al crear la reseña" }, { status: 500 });
  }
}
