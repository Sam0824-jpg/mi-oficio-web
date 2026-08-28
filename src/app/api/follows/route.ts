import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { requireUserId } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { toggleFollowBody, updateFollowPrefsBody } from "@/lib/schemas";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json([]);
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: { follows: true }
    });

    if (!user) return NextResponse.json([]);

    // Return list of follows
    return NextResponse.json(user.follows);
  } catch (error) {
    console.error("Error fetching follows:", error);
    return NextResponse.json([], { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;

    const parsed = parseBody(toggleFollowBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { oficioId } = parsed.data;

    const prisma = getPrisma();
    const existingFollow = await prisma.follow.findUnique({
      where: {
        userId_oficioId: {
          userId: authz.userId,
          oficioId
        }
      }
    });

    if (existingFollow) {
      await prisma.follow.delete({
        where: { id: existingFollow.id }
      });
      return NextResponse.json({ isFollowing: false });
    }

    await prisma.follow.create({
      data: {
        userId: authz.userId,
        oficioId
      }
    });
    return NextResponse.json({ isFollowing: true });
  } catch (error) {
    console.error("Error toggling follow:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;

    const parsed = parseBody(updateFollowPrefsBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { oficioId, notifyJobs, notifyPosts } = parsed.data;

    const prisma = getPrisma();
    const existingFollow = await prisma.follow.findUnique({
      where: {
        userId_oficioId: {
          userId: authz.userId,
          oficioId
        }
      }
    });

    if (!existingFollow) {
      const newFollow = await prisma.follow.create({
        data: {
          userId: authz.userId,
          oficioId,
          notifyJobs: notifyJobs ?? false,
          notifyPosts: notifyPosts ?? false
        }
      });
      return NextResponse.json(newFollow);
    }

    const updatedFollow = await prisma.follow.update({
      where: { id: existingFollow.id },
      data: {
        notifyJobs: notifyJobs ?? existingFollow.notifyJobs,
        notifyPosts: notifyPosts ?? existingFollow.notifyPosts
      }
    });
    return NextResponse.json(updatedFollow);
  } catch (error) {
    console.error("Error updating follow prefs:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
