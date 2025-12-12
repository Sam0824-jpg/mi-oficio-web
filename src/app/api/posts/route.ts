import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";

// GET: Fetch all posts
export async function GET() {
  try {
    const prisma = getPrisma();
    const posts = await prisma.post.findMany({
      include: {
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
    const { content, imageUrl } = body;

    if (!content) {
      return NextResponse.json({ error: "Content is required" }, { status: 400 });
    }

    const prisma = getPrisma();
    const post = await prisma.post.create({
      data: {
        content,
        imageUrl,
        authorId: userId
      }
    });

    return NextResponse.json(post, { status: 201 });
  } catch (error) {
    console.error("Error creating post:", error);
    return NextResponse.json({ error: "Error creating post" }, { status: 500 });
  }
}
