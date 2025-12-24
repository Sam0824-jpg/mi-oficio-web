import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { sendNewPostEmail } from "@/lib/email";

// GET: Fetch all posts
export async function GET() {
  try {
    const prisma = getPrisma();
    const userId = await getCurrentUserId();

    const posts = await prisma.post.findMany({
      include: {
        oficio: {
            select: {
                id: true,
                titulo: true,
                logo: true // Add logo if needed for display
            }
        },
        author: {
          select: {
            name: true,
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
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json(posts);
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
    const { content, imageUrl, oficioId } = body;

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

    const post = await prisma.post.create({
      data: {
        content,
        imageUrl,
        authorId: userId,
        oficioId // Save the selected profile ID
      }
    });

    // Notify Followers
    if (oficioId) {
       (async () => {
          try {
             const oficio = await prisma.oficio.findUnique({ where: { id: oficioId }, select: { titulo: true } });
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
