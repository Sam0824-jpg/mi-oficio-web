import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const prisma = getPrisma();
    const userId = await getCurrentUserId();

    if (!userId) {
      return NextResponse.json([]); // No recommendations for guests
    }

    // 1. Gather User Interests: Followed Oficios and Saved Content Oficios
    const [follows, savedPosts, savedJobs, savedItems] = await Promise.all([
      prisma.follow.findMany({ 
        where: { userId }, 
        select: { oficioId: true } 
      }),
      prisma.savedPost.findMany({ 
        where: { userId }, 
        select: { post: { select: { oficioId: true } } } 
      }),
      prisma.savedVacante.findMany({ 
        where: { userId }, 
        select: { vacante: { select: { oficioId: true } } } 
      }),
      prisma.savedCatalogItem.findMany({ 
        where: { userId }, 
        select: { item: { select: { oficioId: true } } } 
      })
    ]);

    // Extract unique Oficio IDs
    const directOficioIds = new Set<number>();
    follows.forEach((f: any) => directOficioIds.add(f.oficioId));
    savedPosts.forEach((s: any) => { if (s.post.oficioId) directOficioIds.add(s.post.oficioId); });
    savedJobs.forEach((s: any) => directOficioIds.add(s.vacante.oficioId));
    savedItems.forEach((s: any) => directOficioIds.add(s.item.oficioId));

    const directIdsArray = Array.from(directOficioIds);

    if (directIdsArray.length === 0) {
        // Fallback: If user has no interactions, maybe return nothing or trending? 
        // For now, return empty as per "based on saved/followed".
        return NextResponse.json([]);
    }

    // 2. Find Categories of these Oficios to find "Similar"
    const relevantOficios = await prisma.oficio.findMany({
        where: { id: { in: directIdsArray } },
        select: { categories: { select: { id: true } } }
    });

    const categoryIds = new Set<number>();
    relevantOficios.forEach(o => o.categories.forEach(c => categoryIds.add(c.id)));
    const categoryIdsArray = Array.from(categoryIds);

    // 3. Fetch Recommended Posts
    // Criteria: 
    // - From followed/saved Oficios (High Priority - implicitly handled by sort or just included)
    // - From Oficios in same categories (Similar)
    // - Exclude own posts
    
    const posts = await prisma.post.findMany({
      where: {
        authorId: { not: userId }, // Exclude own posts
        OR: [
            { oficioId: { in: directIdsArray } }, // Direct interest
            { 
              oficio: { 
                categories: { 
                    some: { id: { in: categoryIdsArray } } 
                } 
              } 
            } // Similar interest
        ]
      },
      include: {
        oficio: {
            select: {
                id: true,
                titulo: true,
                logo: true
            }
        },
        author: {
          select: {
            name: true,
            oficios: {
              select: { titulo: true },
              take: 1
            }
          }
        },
        savedBy: {
            where: { userId: userId },
            select: { userId: true }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 20
    });

    return NextResponse.json(posts);
  } catch (error) {
    console.error("Error fetching recommended posts:", error);
    return NextResponse.json({ error: "Error fetching recommendations" }, { status: 500 });
  }
}
