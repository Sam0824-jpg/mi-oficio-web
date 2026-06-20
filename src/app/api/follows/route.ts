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

    const parsedOficioId = parseInt(String(oficioId));
    if (!oficioId || isNaN(parsedOficioId) || parsedOficioId <= 0) {
      return NextResponse.json({ error: "Oficio ID inválido" }, { status: 400 });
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
          oficioId: parsedOficioId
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
          oficioId: parsedOficioId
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

export async function PUT(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { oficioId, notifyJobs, notifyPosts } = await req.json();

    const parsedId = parseInt(String(oficioId));
    if (!oficioId || isNaN(parsedId) || parsedId <= 0) {
      return NextResponse.json({ error: "Oficio ID inválido" }, { status: 400 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Update preferences
    // If not following, this might fail or we should decide if we create a follow?
    // Design decision: You must be following to have prefs.
    // If we try to update prefs for a non-existing follow, we could either error or auto-follow.
    // Let's assume auto-follow logic or just update if exists.
    // Implementation Plan said: "If user checks a box -> Auto-follow implied".
    
    const existingFollow = await prisma.follow.findUnique({
      where: {
        userId_oficioId: {
          userId: user.id,
          oficioId: parsedId
        }
      }
    });

    if (!existingFollow) {
      // Create new follow with these prefs
      const newFollow = await prisma.follow.create({
        data: {
          userId: user.id,
          oficioId: parsedId,
          notifyJobs: notifyJobs ?? false,
          notifyPosts: notifyPosts ?? false
        }
      });
      return NextResponse.json(newFollow);
    } else {
        // Update existing
        const updatedFollow = await prisma.follow.update({
            where: { id: existingFollow.id },
            data: {
                notifyJobs: notifyJobs ?? existingFollow.notifyJobs,
                notifyPosts: notifyPosts ?? existingFollow.notifyPosts
            }
        });
        return NextResponse.json(updatedFollow);
    }

  } catch (error) {
    console.error("Error updating follow prefs:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
