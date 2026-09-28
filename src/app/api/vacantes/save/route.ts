import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireOnboardedUser } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { saveVacanteBody } from "@/lib/schemas";

export async function POST(req: Request) {
    try {
        const authz = await requireOnboardedUser();
        if (!authz.ok) return authz.response;

        const parsed = parseBody(saveVacanteBody, await req.json());
        if (!parsed.ok) return parsed.response;
        const parsedId = parsed.data.vacanteId;

        const prisma = getPrisma();
        const existing = await prisma.savedVacante.findUnique({
            where: {
                userId_vacanteId: {
                    userId: authz.userId,
                    vacanteId: parsedId
                }
            },
            select: { id: true },
        });

        if (existing) {
            await prisma.savedVacante.delete({
                where: { id: existing.id }
            });
            return NextResponse.json({ isSaved: false });
        }

        await prisma.savedVacante.create({
            data: {
                userId: authz.userId,
                vacanteId: parsedId
            }
        });
        return NextResponse.json({ isSaved: true });

    } catch (error) {
        console.error("Error toggling saved job:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
