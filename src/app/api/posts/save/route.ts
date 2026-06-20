import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { postId } = await req.json();

    const parsedPostId = parseInt(String(postId));
    if (!postId || isNaN(parsedPostId) || parsedPostId <= 0) {
      return NextResponse.json({ error: "Post ID inválido" }, { status: 400 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if already saved
    const existingSave = await prisma.savedPost.findUnique({
      where: {
        userId_postId: {
            userId: user.id,
            postId: parsedPostId
        }
      }
    });

    let isSaved = false;

    if (existingSave) {
      // Unsave
      await prisma.savedPost.delete({
        where: { id: existingSave.id }
      });
      isSaved = false;
    } else {
      // Save
      await prisma.savedPost.create({
        data: {
          userId: user.id,
          postId: parsedPostId
        }
      });
      isSaved = true;
    }

    return NextResponse.json({ isSaved });
  } catch (error) {
    console.error("Error toggling saved post:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
