import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId, requireOficioOwner, requireVerifiedUser } from "@/lib/auth";
import { sendNewPostEmail } from "@/lib/email";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { VERIFIED_OWNER_WHERE } from "@/lib/public-listing";
import { startOfMexicoWeek } from "@/lib/week";
import { parseBody } from "@/lib/parse-body";
import { createPostBody } from "@/lib/schemas";
import { clampLimit, olderThanCursor, takePage } from "@/lib/cursor";

// GET: Fetch posts (location + followed in SQL; score only the page)
export async function GET(req: Request) {
  try {
    const prisma = getPrisma();
    const userId = await getCurrentUserId();
    
    const { searchParams } = new URL(req.url);
    const oficioId = searchParams.get('oficioId');
    const limit = clampLimit(searchParams.get("limit"), 20, 50);
    const cursorFilter = olderThanCursor(searchParams.get("cursor"), "createdAt");

    const scope = searchParams.get('scope') || 'pais';
    const localidadesParam = searchParams.get('localidades') || '';
    const estado = searchParams.get('estado') || '';
    const feedLocalidades = localidadesParam
      ? localidadesParam.split(',').map(l => l.trim()).filter(Boolean)
      : [];

    const followedIdsParam = searchParams.get('followedOficioIds') || '';
    const followedOficioIds = followedIdsParam
      ? followedIdsParam.split(',').map(Number).filter(Boolean)
      : [];

    const postSelect = {
        id: true,
        content: true,
        imageUrl: true,
        images: true,
        createdAt: true,
        authorId: true,
        oficioId: true,
        oficio: {
            select: {
                id: true,
                titulo: true,
                logo: true,
                localidad: true,
                estado: true,
            }
        },
        author: {
          select: {
            name: true,
            subscriptions: {
              select: { planType: true, status: true, currentPeriodEnd: true },
            },
            oficios: {
              select: { titulo: true },
              take: 1
            }
          }
        },
        savedBy: {
            where: { userId: userId ?? -1 },
            select: { userId: true }
        }
    } as const;

    if (oficioId) {
      const rows = await prisma.post.findMany({
        where: {
          AND: [
            { oficioId: parseInt(oficioId, 10) },
            { oficio: VERIFIED_OWNER_WHERE },
            cursorFilter,
          ],
        },
        select: postSelect,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
      });
      return NextResponse.json(takePage(rows, limit, (p) => ({ id: p.id, at: p.createdAt })));
    }

    const locationClauses: Prisma.PostWhereInput[] = [];
    if (scope === 'localidad' && feedLocalidades.length > 0) {
      locationClauses.push({
        oficio: {
          OR: feedLocalidades.map((loc) => ({
            localidad: { contains: loc, mode: 'insensitive' as const },
          })),
        },
      });
    } else if (scope === 'estado' && estado) {
      locationClauses.push({
        oficio: { estado: { contains: estado, mode: 'insensitive' } },
      });
    }

    const locationWhere: Prisma.PostWhereInput =
      locationClauses.length > 0 ? { OR: locationClauses } : {};

    const feedOr: Prisma.PostWhereInput[] = [];
    if (locationWhere.OR) feedOr.push(...locationWhere.OR);
    if (followedOficioIds.length > 0) {
      feedOr.push({ oficioId: { in: followedOficioIds } });
    }
    const feedWhere: Prisma.PostWhereInput = {
      AND: [
        feedOr.length > 0 ? { OR: feedOr } : {},
        { oficio: VERIFIED_OWNER_WHERE },
        cursorFilter,
      ],
    };

    const rows = await prisma.post.findMany({
      where: feedWhere,
      select: postSelect,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
    });
    const page = takePage(rows, limit, (p) => ({ id: p.id, at: p.createdAt }));
    const posts = page.items;

    const now = new Date();

    const normalize = (s?: string | null) =>
      (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

    const scoredPosts = posts.map(post => {
      const subs = post.author.subscriptions || [];
      const activeSub = subs.find((s) =>
        (s.status === 'active' || s.status === 'trialing') &&
        (!s.currentPeriodEnd || new Date(s.currentPeriodEnd) > now)
      );
      const plan = activeSub ? activeSub.planType : 'PROFESSIONAL_FREE';
      let boostMs = 0;
      if (plan === 'PROFESSIONAL_PREMIUM') boostMs = 12 * 60 * 60 * 1000;
      else if (plan === 'PROFESSIONAL_BASIC') boostMs = 4 * 60 * 60 * 1000;
      const boostedDate = new Date(post.createdAt).getTime() + boostMs;

      const postOficioId = post.oficioId;
      const isFollowed = postOficioId ? followedOficioIds.includes(postOficioId) : false;

      let locationMatch = 0;
      if (scope !== 'pais' && post.oficio) {
        const postLocalidad = normalize(post.oficio.localidad);
        const postEstado = normalize(post.oficio.estado);
        if (scope === 'localidad' && feedLocalidades.length > 0) {
          const normLocs = feedLocalidades.map(normalize);
          if (normLocs.some(loc => postLocalidad.includes(loc) || loc.includes(postLocalidad))) {
            locationMatch = 2;
          } else if (normalize(estado) && postEstado.includes(normalize(estado))) {
            locationMatch = 1;
          }
        } else if (scope === 'estado' && estado) {
          if (postEstado.includes(normalize(estado))) locationMatch = 1;
        }
      }

      const priority = isFollowed ? 3 : locationMatch === 2 ? 2 : locationMatch === 1 ? 1 : 0;

      return { ...post, boostedDate, priority };
    });

    scoredPosts.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return b.boostedDate - a.boostedDate;
    });

    return NextResponse.json({
      items: scoredPosts,
      hasMore: page.hasMore,
      nextCursor: page.nextCursor,
    });

  } catch (error) {
    console.error("Error fetching posts:", error);
    return NextResponse.json({ error: "Error fetching posts" }, { status: 500 });
  }
}


// POST: Create a new post
export async function POST(req: Request) {
  try {
    const authz = await requireVerifiedUser();
    if (!authz.ok) return authz.response;
    const { userId } = authz;

    const parsed = parseBody(createPostBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { content, imageUrl, images, oficioId } = parsed.data;

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        subscriptions: {
          select: { planType: true, status: true, currentPeriodEnd: true },
        },
      },
    });
    const features = getSubscriptionFeatures(getUserActivePlan(user)) as {
      canCreatePosts?: boolean;
      maxPostsPerWeek?: number;
      imagesPerPost?: number;
    };
    if (!features.canCreatePosts) {
      return NextResponse.json(
        { error: "Tu plan actual no permite publicar. Actualiza tu suscripción." },
        { status: 403 }
      );
    }

    const maxPostsPerWeek = features.maxPostsPerWeek ?? 0;
    if (maxPostsPerWeek < 999) {
      const postsThisWeek = await prisma.post.count({
        where: { authorId: userId, createdAt: { gte: startOfMexicoWeek() } },
      });
      if (postsThisWeek >= maxPostsPerWeek) {
        return NextResponse.json(
          { error: `Has alcanzado el límite de ${maxPostsPerWeek} publicaciones por semana de tu plan.` },
          { status: 403 }
        );
      }
    }

    if (oficioId) {
      const owner = await requireOficioOwner(oficioId, userId);
      if (!owner.ok) return owner.response;
    }

    const maxImages = features.imagesPerPost ?? 1;
    const rawImages = Array.isArray(images)
      ? images.filter((url) => url.length > 0)
      : typeof imageUrl === "string" && imageUrl
        ? [imageUrl]
        : [];
    const finalImages = rawImages.slice(0, Math.max(1, maxImages));

    const post = await prisma.post.create({
      data: {
        content,
        imageUrl: finalImages.length > 0 ? finalImages[0] : null, // Backward compatibility
        images: finalImages,
        authorId: userId,
        oficioId // Save the selected profile ID
      },
      select: { id: true },
    });

    // Notify Followers
    if (oficioId) {
       (async () => {
          try {
             const oficio = await prisma.oficio.findUnique({
               where: { id: oficioId },
               select: { titulo: true, ownerId: true },
             });
             if (!oficio) return;

             const followers = await prisma.follow.findMany({
                where: {
                   oficioId,
                   notifyPosts: true,
                },
                select: {
                   user: { select: { email: true } },
                },
                take: 200,
                orderBy: { id: "desc" },
             });

             const emailPromises = followers
                .filter(f => f.user.email) // Ensure email exists
                .map(f => sendNewPostEmail(f.user.email, oficio.titulo, content, oficio.ownerId, oficioId));
             
             await Promise.allSettled(emailPromises);
          } catch (err) {
             console.error("Error sending post notifications:", err);
          }
       })();
    }

    return NextResponse.json(post, { status: 201 });
  } catch (error) {
    console.error("Error creating post:", error);
    return NextResponse.json({ error: "Error creating post" }, { status: 500 });
  }
}
