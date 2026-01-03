import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session || !session.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { vacanteId } = await req.json();

    if (!vacanteId) {
      return NextResponse.json({ error: "Vacante ID required" }, { status: 400 });
    }
    
    // Find User
    const user = await prisma.user.findUnique({
        where: { email: session.user.email }, 
    });
    
    if (!user) {
         return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if already saved
    const existing = await prisma.savedVacante.findUnique({
      where: {
        userId_vacanteId: {
          userId: user.id,
          vacanteId: Number(vacanteId),
        },
      },
    });

    if (existing) {
      // Unsave
      await prisma.savedVacante.delete({
        where: { id: existing.id },
      });
      return NextResponse.json({ saved: false });
    } else {
      // Save
      await prisma.savedVacante.create({
        data: {
          userId: user.id,
          vacanteId: Number(vacanteId),
        },
      });
      return NextResponse.json({ saved: true });
    }
  } catch (error) {
    console.error("Error toggling saved job:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
