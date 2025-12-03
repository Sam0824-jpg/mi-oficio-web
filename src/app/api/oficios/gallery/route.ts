import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "SECRETO_DE_FALLBACK";

// Helper to get authenticated user ID
function getUserId(req: Request): number | null {
  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number };
    return decoded.userId;
  } catch (err) {
    return null;
  }
}

export async function POST(req: Request) {
  try {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { url } = await req.json();
    if (!url) return NextResponse.json({ error: "URL is required" }, { status: 400 });

    const prisma = getPrisma();
    
    // Get user's oficio
    const oficio = await prisma.oficio.findFirst({ where: { ownerId: userId } });
    if (!oficio) return NextResponse.json({ error: "Oficio not found" }, { status: 404 });

    const foto = await prisma.foto.create({
      data: {
        url,
        oficioId: oficio.id
      }
    });

    return NextResponse.json(foto, { status: 201 });
  } catch (error) {
    console.error("Error adding photo:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const userId = getUserId(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ error: "ID is required" }, { status: 400 });

    const prisma = getPrisma();

    // Verify ownership
    const foto = await prisma.foto.findUnique({
      where: { id: parseInt(id) },
      include: { oficio: true }
    });

    if (!foto) return NextResponse.json({ error: "Photo not found" }, { status: 404 });
    if (foto.oficio.ownerId !== userId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await prisma.foto.delete({ where: { id: parseInt(id) } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting photo:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
