import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;

    const { postId } = await req.json();
    const parsedPostId = parseInt(String(postId), 10);
    if (!Number.isFinite(parsedPostId) || parsedPostId <= 0) {
      return NextResponse.json({ error: "Post ID inválido" }, { status: 400 });
    }

    const prisma = getPrisma();
    const existingSave = await prisma.savedPost.findUnique({
      where: {
        userId_postId: {
            userId: authz.userId,
            postId: parsedPostId
        }
      }
    });

    if (existingSave) {
      await prisma.savedPost.delete({
        where: { id: existingSave.id }
      });
      return NextResponse.json({ isSaved: false });
    }

    await prisma.savedPost.create({
      data: {
        userId: authz.userId,
        postId: parsedPostId
      }
    });
    return NextResponse.json({ isSaved: true });
  } catch (error) {
    console.error("Error toggling saved post:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
