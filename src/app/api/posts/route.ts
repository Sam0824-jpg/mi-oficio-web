import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId, requireOficioOwner, requireUserId } from "@/lib/auth";
import { sendNewPostEmail } from "@/lib/email";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { startOfMexicoWeek } from "@/lib/week";

// GET: Fetch posts (location + followed in SQL; score only the page)
export async function GET(req: Request) {
  try {
    const prisma = getPrisma();
    const userId = await getCurrentUserId();
    
    const { searchParams } = new URL(req.url);
    const oficioId = searchParams.get('oficioId');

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

    const postInclude = {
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
      const posts = await prisma.post.findMany({
        where: { oficioId: parseInt(oficioId, 10) },
        include: postInclude,
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
      return NextResponse.json(posts);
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

    type FeedPost = Prisma.PostGetPayload<{ include: typeof postInclude }>;

    const [locationPosts, followedPosts] = await Promise.all([
      prisma.post.findMany({
        where: locationWhere,
        include: postInclude,
        orderBy: { createdAt: 'desc' },
        take: 60,
      }),
      followedOficioIds.length > 0
        ? prisma.post.findMany({
            where: { oficioId: { in: followedOficioIds } },
            include: postInclude,
            orderBy: { createdAt: 'desc' },
            take: 40,
          })
        : Promise.resolve([] as FeedPost[]),
    ]);

    const byId = new Map<number, (typeof locationPosts)[number]>();
    for (const post of [...followedPosts, ...locationPosts]) {
      byId.set(post.id, post);
    }
    const posts = [...byId.values()];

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

    return NextResponse.json(scoredPosts);

  } catch (error) {
    console.error("Error fetching posts:", error);
    return NextResponse.json({ error: "Error fetching posts" }, { status: 500 });
  }
}


// POST: Create a new post
export async function POST(req: Request) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;
    const { userId } = authz;

    const body = await req.json();
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (!content) {
      return NextResponse.json({ error: "Content is required" }, { status: 400 });
    }
    if (content.length > 4000) {
      return NextResponse.json({ error: "El texto es demasiado largo." }, { status: 400 });
    }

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

    const oficioId = body.oficioId != null ? parseInt(String(body.oficioId), 10) : undefined;
    if (oficioId) {
      if (!Number.isFinite(oficioId)) {
        return NextResponse.json({ error: "Invalid profile selected" }, { status: 403 });
      }
      const owner = await requireOficioOwner(oficioId, userId);
      if (!owner.ok) return owner.response;
    }

    const maxImages = features.imagesPerPost ?? 1;
    const rawImages = Array.isArray(body.images)
      ? body.images.filter((url: unknown): url is string => typeof url === "string" && url.length > 0)
      : typeof body.imageUrl === "string" && body.imageUrl
        ? [body.imageUrl]
        : [];
    const finalImages = rawImages.slice(0, Math.max(1, maxImages));

    const post = await prisma.post.create({
      data: {
        content,
        imageUrl: finalImages.length > 0 ? finalImages[0] : null, // Backward compatibility
        images: finalImages,
        authorId: userId,
        oficioId // Save the selected profile ID
      }
    });

    // Notify Followers
    if (oficioId) {
       (async () => {
          try {
             const oficio = await prisma.oficio.findUnique({ where: { id: oficioId }, select: { titulo: true, logo: true } });
             if (!oficio) return;

             const followers = await prisma.follow.findMany({
                where: { 
                   oficioId,
                   notifyPosts: true
                },
                include: {
                   user: { select: { email: true } }
                }
             });

             const emailPromises = followers
                .filter(f => f.user.email) // Ensure email exists
                .map(f => sendNewPostEmail(f.user.email, oficio.titulo, content, post.id));
             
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
