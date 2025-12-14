import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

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
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { oficioId } = body;

    if (!oficioId) {
      return NextResponse.json({ error: "Oficio ID required" }, { status: 400 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if already following
    const existingFollow = await prisma.follow.findUnique({
      where: {
        userId_oficioId: {
          userId: user.id,
          oficioId: parseInt(oficioId)
        }
      }
    });

    let isFollowing = false;

    if (existingFollow) {
      // Unfollow
      await prisma.follow.delete({
        where: { id: existingFollow.id }
      });
      isFollowing = false;
    } else {
      // Follow
      await prisma.follow.create({
        data: {
          userId: user.id,
          oficioId: parseInt(oficioId)
        }
      });
      isFollowing = true;
    }

    return NextResponse.json({ isFollowing });
  } catch (error) {
    console.error("Error toggling follow:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
