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
                logo: true
            }
        },
        author: {
          select: {
            name: true,
            subscriptions: true, // Fetch subscriptions for Time Boost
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
      // Remove DB sorting to do it in memory
    });

    // --- TIME BOOST LOGIC (PREMIUM PRIORITY) ---
    const now = new Date();
    const boostedPosts = posts.map(post => {
        let boostMs = 0;
        
        // Check Author's Plan
        // @ts-ignore
        const subs = post.author.subscriptions || [];
        // FIX A: Verificar currentPeriodEnd para no dar boost a subs vencidas
        const activeSub = subs.find((s: any) =>
            (s.status === 'active' || s.status === 'trialing') &&
            (!s.currentPeriodEnd || new Date(s.currentPeriodEnd) > now)
        );
        const plan = activeSub ? activeSub.planType : 'PROFESSIONAL_FREE';

        if (plan === 'PROFESSIONAL_PREMIUM') boostMs = 12 * 60 * 60 * 1000; // +12 Hours
        else if (plan === 'PROFESSIONAL_BASIC') boostMs = 4 * 60 * 60 * 1000; // +4 Hours

        return {
            ...post,
            boostedDate: new Date(post.createdAt).getTime() + boostMs
        };
    });

    // Sort Descending by Boosted Date
    boostedPosts.sort((a, b) => b.boostedDate - a.boostedDate);

    // Remove temp field before sending? Or just send it (client ignores it)
    // Cleaner to just return the posts structure.
    
    return NextResponse.json(boostedPosts);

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
