import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId, requireUserId, requireVerifiedUser } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { toggleFollowBody, updateFollowPrefsBody } from "@/lib/schemas";
import { clampLimit } from "@/lib/cursor";
import { isUniqueConstraintError } from "@/lib/prisma-error";

export async function GET(req: Request) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json([]);
    }

    const { searchParams } = new URL(req.url);
    const limit = clampLimit(searchParams.get("limit"), 200, 200);
    const prisma = getPrisma();
    const follows = await prisma.follow.findMany({
      where: { userId },
      select: {
        oficioId: true,
        notifyJobs: true,
        notifyPosts: true,
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json(follows);
  } catch (error) {
    console.error("Error fetching follows:", error);
    return NextResponse.json([], { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const authz = await requireVerifiedUser();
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
      },
      select: { id: true },
    });

    if (existingFollow) {
      await prisma.follow.delete({
        where: { id: existingFollow.id }
      });
      return NextResponse.json({ isFollowing: false });
    }

    try {
      await prisma.follow.create({
        data: {
          userId: authz.userId,
          oficioId
        }
      });
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;
    }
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
    const followKey = {
      userId_oficioId: {
        userId: authz.userId,
        oficioId
      }
    };

    let existingFollow = await prisma.follow.findUnique({
      where: followKey,
      select: { id: true, notifyJobs: true, notifyPosts: true },
    });

    if (!existingFollow) {
      try {
        const newFollow = await prisma.follow.create({
          data: {
            userId: authz.userId,
            oficioId,
            notifyJobs: notifyJobs ?? false,
            notifyPosts: notifyPosts ?? false
          },
          select: { oficioId: true, notifyJobs: true, notifyPosts: true },
        });
        return NextResponse.json(newFollow);
      } catch (error) {
        if (!isUniqueConstraintError(error)) throw error;
        existingFollow = await prisma.follow.findUnique({
          where: followKey,
          select: { id: true, notifyJobs: true, notifyPosts: true },
        });
        if (!existingFollow) throw error;
      }
    }

    const updatedFollow = await prisma.follow.update({
      where: { id: existingFollow.id },
      data: {
        notifyJobs: notifyJobs ?? existingFollow.notifyJobs,
        notifyPosts: notifyPosts ?? existingFollow.notifyPosts
      },
      select: { oficioId: true, notifyJobs: true, notifyPosts: true },
    });
    return NextResponse.json(updatedFollow);
  } catch (error) {
    console.error("Error updating follow prefs:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
