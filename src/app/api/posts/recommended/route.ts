import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { VERIFIED_OWNER_WHERE } from "@/lib/public-listing";

export async function GET(req: Request) {
  try {
    const prisma = getPrisma();
    const userId = await getCurrentUserId();

    if (!userId) {
      return NextResponse.json([]);
    }

    const { searchParams } = new URL(req.url);
    const localidadesParam = searchParams.get('localidades') || '';
    const estado = searchParams.get('estado') || '';
    const scope = searchParams.get('scope') || 'pais';
    const feedLocalidades = localidadesParam
      ? localidadesParam.split(',').map((l: string) => l.trim()).filter(Boolean)
      : [];

    // 1. Obtener los oficios que el usuario sigue directamente
    const follows = await prisma.follow.findMany({
      where: { userId },
      select: { oficioId: true },
      take: 200,
      orderBy: { id: "desc" },
    });

    const followedOficioIds = follows.map((f: any) => f.oficioId);

    let posts: any[] = [];

    if (followedOficioIds.length > 0) {
      // 2. Obtener las categorías de los oficios seguidos
      const followedOficios = await prisma.oficio.findMany({
        where: { id: { in: followedOficioIds } },
        select: { categories: { select: { id: true } } }
      });

      const categoryIds = new Set<number>();
      followedOficios.forEach((o: any) => o.categories.forEach((c: any) => categoryIds.add(c.id)));
      const categoryIdsArray = Array.from(categoryIds);

      // 3. Buscar posts de negocios que tengan el mismo oficio/categoría
      //    PERO que NO sean los que el usuario ya sigue (para que sea "descubrimiento")
      posts = await prisma.post.findMany({
        where: {
          authorId: { not: userId },
          oficioId: { notIn: followedOficioIds }, // Excluir seguidos (ya aparecen en feed)
          oficio: {
            ...VERIFIED_OWNER_WHERE,
            categories: {
              some: { id: { in: categoryIdsArray } }
            }
          }
        },
        select: {
          id: true,
          content: true,
          imageUrl: true,
          images: true,
          createdAt: true,
          authorId: true,
          oficioId: true,
          oficio: {
            select: { id: true, titulo: true, logo: true, localidad: true, estado: true }
          },
          author: {
            select: {
              name: true,
              oficios: { select: { titulo: true }, take: 1 }
            }
          },
          savedBy: {
            where: { userId },
            select: { userId: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 30
      });
    }

    // 4. Fallback: si no hay recomendados por seguidos, usar posts populares de la localidad
    if (posts.length === 0) {
      const where: any = {
        authorId: { not: userId },
        oficio: { ...VERIFIED_OWNER_WHERE },
      };

      // Filtrar por localidad si hay scope configurado
      if (scope === 'localidad' && feedLocalidades.length > 0) {
        where.oficio = {
          ...VERIFIED_OWNER_WHERE,
          OR: feedLocalidades.map((loc: string) => ({
            localidad: { contains: loc, mode: 'insensitive' }
          }))
        };
      } else if (scope === 'estado' && estado) {
        where.oficio = {
          ...VERIFIED_OWNER_WHERE,
          estado: { contains: estado, mode: 'insensitive' }
        };
      }

      posts = await prisma.post.findMany({
        where,
        select: {
          id: true,
          content: true,
          imageUrl: true,
          images: true,
          createdAt: true,
          authorId: true,
          oficioId: true,
          oficio: {
            select: { id: true, titulo: true, logo: true, localidad: true, estado: true }
          },
          author: {
            select: {
              name: true,
              oficios: { select: { titulo: true }, take: 1 }
            }
          },
          savedBy: {
            where: { userId },
            select: { userId: true }
          }
        },
        // Ordenar por guardados (popularidad) + recientes
        orderBy: { createdAt: 'desc' },
        take: 20
      });
    }

    // 5. Si hay scope de localidad, priorizar los de la localidad en recomendados
    if (scope === 'localidad' && feedLocalidades.length > 0) {
      const normalize = (s?: string | null) =>
        (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
      const normLocs = feedLocalidades.map(normalize);

      posts.sort((a: any, b: any) => {
        const aLocal = normalize(a.oficio?.localidad);
        const bLocal = normalize(b.oficio?.localidad);
        const aMatch = normLocs.some(loc => aLocal.includes(loc) || loc.includes(aLocal)) ? 1 : 0;
        const bMatch = normLocs.some(loc => bLocal.includes(loc) || loc.includes(bLocal)) ? 1 : 0;
        if (bMatch !== aMatch) return bMatch - aMatch;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    }

    return NextResponse.json(posts.slice(0, 20));
  } catch (error) {
    console.error("Error fetching recommended posts:", error);
    return NextResponse.json({ error: "Error fetching recommendations" }, { status: 500 });
  }
}
