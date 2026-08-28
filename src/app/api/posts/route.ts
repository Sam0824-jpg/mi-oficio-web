import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { sendNewPostEmail } from "@/lib/email";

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
    const userId = await getCurrentUserId();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { content, imageUrl, images, oficioId } = body;

    if (!content) {
      return NextResponse.json({ error: "Content is required" }, { status: 400 });
    }

    const prisma = getPrisma();

    // Verify ownership of oficio if provided
    if (oficioId) {
        const oficio = await prisma.oficio.findUnique({ where: { id: oficioId } });
        if (!oficio || oficio.ownerId !== userId) {
            return NextResponse.json({ error: "Invalid profile selected" }, { status: 403 });
        }
    }

    // Normalize images
    let finalImages: string[] = [];
    if (images && Array.isArray(images)) {
        finalImages = images;
    } else if (imageUrl) {
        finalImages = [imageUrl];
    }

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
