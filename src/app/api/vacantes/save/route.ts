import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";

export async function POST(req: Request) {
    try {
        const authz = await requireUserId();
        if (!authz.ok) return authz.response;

        const { vacanteId } = await req.json();
        const parsedId = Number(vacanteId);
        if (!Number.isFinite(parsedId) || parsedId <= 0) {
             return NextResponse.json({ error: "Missing vacanteId" }, { status: 400 });
        }

        const prisma = getPrisma();
        const existing = await prisma.savedVacante.findUnique({
            where: {
                userId_vacanteId: {
                    userId: authz.userId,
                    vacanteId: parsedId
                }
            }
        });

        if (existing) {
            await prisma.savedVacante.delete({
                where: { id: existing.id }
            });
            return NextResponse.json({ saved: false });
        }

        await prisma.savedVacante.create({
            data: {
                userId: authz.userId,
                vacanteId: parsedId
            }
        });
        return NextResponse.json({ saved: true });

    } catch (error) {
        console.error("Error toggling saved job:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
