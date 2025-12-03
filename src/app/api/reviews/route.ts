import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { headers } from "next/headers";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "SECRETO_DE_FALLBACK";

export async function POST(req: Request) {
  try {
    const headersList = await headers();
    const token = headersList.get("authorization")?.split(" ")[1];

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let userId: number;
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: number };
      userId = decoded.userId;
    } catch {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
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

    const totalRating = allReviews.reduce((sum, r) => sum + r.rating, 0);
    const newAvgRating = totalRating / allReviews.length;

    const totalRatingPrice = allReviews.reduce((sum, r) => sum + r.ratingPrice, 0);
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
