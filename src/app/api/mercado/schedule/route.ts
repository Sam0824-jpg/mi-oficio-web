
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const body = await req.json();
    const { itemId, frequencyValue, frequencyUnit } = body;

    if (!itemId || !frequencyValue || !frequencyUnit) {
      return NextResponse.json({ error: "Faltan datos requeridos" }, { status: 400 });
    }

    const prisma = getPrisma();

    // Verify ownership
    const item = await prisma.catalogItem.findUnique({
      where: { id: itemId },
      select: {
        id: true,
        oficio: {
          select: { owner: { select: { id: true, email: true } } }
        }
      }
    });

    if (!item) {
        return NextResponse.json({ error: "Item no encontrado" }, { status: 404 });
    }

    if (item.oficio.owner.email !== session.user.email) {
        return NextResponse.json({ error: "No tienes permiso para programar este item" }, { status: 403 });
    }

    // Check if schedule already exists? Maybe replace it.
    // Ideally user has only one schedule per item.
    const existing = await prisma.scheduledRepost.findFirst({
        where: { sourceItemId: itemId }
    });

    if (existing) {
        // Update existing
         // Calculate first nextRunAt
        const now = new Date();
        const nextRun = new Date(now);
        if (frequencyUnit === 'WEEK') {
            nextRun.setDate(now.getDate() + (frequencyValue * 7));
        } else if (frequencyUnit === 'MONTH') {
            nextRun.setMonth(now.getMonth() + frequencyValue);
        }

        const updated = await prisma.scheduledRepost.update({
            where: { id: existing.id },
            data: {
                frequencyValue,
                frequencyUnit,
                nextRunAt: nextRun,
                isActive: true
            }
        });
        return NextResponse.json(updated);
    } else {
        // Create new
        const now = new Date();
        const nextRun = new Date(now);
        if (frequencyUnit === 'WEEK') {
            nextRun.setDate(now.getDate() + (frequencyValue * 7));
        } else if (frequencyUnit === 'MONTH') {
            nextRun.setMonth(now.getMonth() + frequencyValue);
        }

        const created = await prisma.scheduledRepost.create({
            data: {
                userId: item.oficio.owner.id, // User ID is Int
                // Actually my User.id schema is Int. 
                // Wait, item.oficio.owner.id in previous code was sometimes string in API responses?
                // Schema User id is Int. So it should be fine.
                sourceItemId: itemId,
                frequencyValue,
                frequencyUnit,
                nextRunAt: nextRun,
                isActive: true
            }
        });
        return NextResponse.json(created);
    }

  } catch (error) {
    console.error("Error scheduling repost:", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
