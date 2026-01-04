
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { vacanteId } = await req.json();

        if (!vacanteId) {
             return NextResponse.json({ error: "Missing vacanteId" }, { status: 400 });
        }

        const prisma = getPrisma();
        const user = await prisma.user.findUnique({ where: { email: session.user.email } });

        if (!user) {
             return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        // Check if already saved
        const existing = await prisma.savedVacante.findUnique({
            where: {
                userId_vacanteId: {
                    userId: user.id,
                    vacanteId: Number(vacanteId)
                }
            }
        });

        if (existing) {
            // Unsave
            await prisma.savedVacante.delete({
                where: { id: existing.id }
            });
            return NextResponse.json({ saved: false });
        } else {
            // Save
            await prisma.savedVacante.create({
                data: {
                    userId: user.id,
                    vacanteId: Number(vacanteId)
                }
            });
            return NextResponse.json({ saved: true });
        }

    } catch (error) {
        console.error("Error toggling saved job:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
