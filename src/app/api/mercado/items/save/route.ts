import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { itemId } = await req.json();

    const parsedItemId = parseInt(String(itemId));
    if (!itemId || isNaN(parsedItemId) || parsedItemId <= 0) {
      return NextResponse.json({ error: "Item ID inválido" }, { status: 400 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if already saved
    const existingSave = await prisma.savedCatalogItem.findUnique({
      where: {
        userId_catalogItemId: {
            userId: user.id,
            catalogItemId: parsedItemId
        }
      }
    });

    let isSaved = false;

    if (existingSave) {
      // Unsave
      await prisma.savedCatalogItem.delete({
        where: { id: existingSave.id }
      });
      isSaved = false;
    } else {
      // Save
      await prisma.savedCatalogItem.create({
        data: {
            userId: user.id,
            catalogItemId: parsedItemId
        }
      });
      isSaved = true;
    }

    return NextResponse.json({ isSaved });
  } catch (error) {
    console.error("Error toggling saved item:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
