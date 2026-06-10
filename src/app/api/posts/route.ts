import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { sendNewPostEmail } from "@/lib/email";

// GET: Fetch all posts or filter by oficioId
export async function GET(req: Request) {
  try {
    const prisma = getPrisma();
    const userId = await getCurrentUserId();
    
    const { searchParams } = new URL(req.url);
    const oficioId = searchParams.get('oficioId');

    // Parámetros de ubicación del feed
    const scope = searchParams.get('scope') || 'pais';
    const localidadesParam = searchParams.get('localidades') || '';
    const estado = searchParams.get('estado') || '';
    const feedLocalidades = localidadesParam
      ? localidadesParam.split(',').map(l => l.trim()).filter(Boolean)
      : [];

    // IDs de oficios seguidos por el usuario (para priorizar en el feed)
    const followedIdsParam = searchParams.get('followedOficioIds') || '';
    const followedOficioIds = followedIdsParam
      ? followedIdsParam.split(',').map(Number).filter(Boolean)
      : [];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {};
    if (oficioId) {
        where.oficioId = parseInt(oficioId);
    }

    const posts = await prisma.post.findMany({
      where,
      include: {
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
            subscriptions: true,
            oficios: {
              select: {
                titulo: true
              },
              take: 1
            }
          }
        },
        savedBy: {
            where: { userId: userId ?? -1 },
            select: { userId: true }
        }
      },
    });

    // --- ORDENAMIENTO PRIORIZADO ---
    const now = new Date();

    const normalize = (s?: string | null) =>
      (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

    const scoredPosts = posts.map(post => {
      // 1. Plan Boost (horas virtuales agregadas)
      // @ts-ignore
      const subs = post.author.subscriptions || [];
      const activeSub = subs.find((s: any) =>
        (s.status === 'active' || s.status === 'trialing') &&
        (!s.currentPeriodEnd || new Date(s.currentPeriodEnd) > now)
      );
      const plan = activeSub ? activeSub.planType : 'PROFESSIONAL_FREE';
      let boostMs = 0;
      if (plan === 'PROFESSIONAL_PREMIUM') boostMs = 12 * 60 * 60 * 1000;
      else if (plan === 'PROFESSIONAL_BASIC') boostMs = 4 * 60 * 60 * 1000;
      const boostedDate = new Date(post.createdAt).getTime() + boostMs;

      // 2. Prioridad: seguidos > localidad > resto
      const postOficioId = post.oficioId;
      const isFollowed = postOficioId ? followedOficioIds.includes(postOficioId) : false;

      let locationMatch = 0; // 0 = no match, 1 = estado, 2 = localidad
      if (scope !== 'pais' && post.oficio) {
        const postLocalidad = normalize((post.oficio as any).localidad);
        const postEstado = normalize((post.oficio as any).estado);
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

      // Priority score: followed=3, localidad=2, estado=1, resto=0
      const priority = isFollowed ? 3 : locationMatch === 2 ? 2 : locationMatch === 1 ? 1 : 0;

      return { ...post, boostedDate, priority };
    });

    // Filtrar por ubicación si scope no es 'pais'
    let filteredPosts = scoredPosts;
    if (scope === 'localidad' && feedLocalidades.length > 0) {
      const normLocs = feedLocalidades.map(normalize);
      // Mantener seguidos siempre + los que están en la localidad
      filteredPosts = scoredPosts.filter(p =>
        p.priority === 3 || // siempre mostrar seguidos
        normLocs.some(loc => {
          const pl = normalize((p.oficio as any)?.localidad);
          return pl && (pl.includes(loc) || loc.includes(pl));
        })
      );
    } else if (scope === 'estado' && estado) {
      const normEstado = normalize(estado);
      filteredPosts = scoredPosts.filter(p =>
        p.priority === 3 ||
        normalize((p.oficio as any)?.estado).includes(normEstado)
      );
    }

    // Ordenar: primero por priority (desc), luego por boostedDate (desc)
    filteredPosts.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return b.boostedDate - a.boostedDate;
    });

    return NextResponse.json(filteredPosts);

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
