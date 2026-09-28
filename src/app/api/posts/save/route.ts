import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireOnboardedUser } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { savePostBody } from "@/lib/schemas";

export async function POST(req: Request) {
  try {
    const authz = await requireOnboardedUser();
    if (!authz.ok) return authz.response;

    const parsed = parseBody(savePostBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const parsedPostId = parsed.data.postId;

    const prisma = getPrisma();
    const existingSave = await prisma.savedPost.findUnique({
      where: {
        userId_postId: {
            userId: authz.userId,
            postId: parsedPostId
        }
      },
      select: { id: true },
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
