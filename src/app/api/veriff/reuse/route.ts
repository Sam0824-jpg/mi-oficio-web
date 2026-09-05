import { NextResponse } from "next/server";
import { requireOficioOwner, requireUserId } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { getUserActivePlan, getSubscriptionFeatures } from "@/lib/permissions";
import { parseBody } from "@/lib/parse-body";
import { veriffReuseBody } from "@/lib/schemas";

export async function POST(req: Request) {
    try {
        const authz = await requireUserId();
        if (!authz.ok) return authz.response;

        const parsed = parseBody(veriffReuseBody, await req.json());
        if (!parsed.ok) return parsed.response;
        const { targetOficioId } = parsed.data;

        const owner = await requireOficioOwner(targetOficioId, authz.userId);
        if (!owner.ok) {
            return NextResponse.json({ error: "Oficio not found or not owned by user" }, { status: 404 });
        }

        const prisma = getPrisma();
        const subscriber = await prisma.user.findUnique({
            where: { id: authz.userId },
            select: {
                subscriptions: {
                    select: { planType: true, status: true, currentPeriodEnd: true },
                },
            },
        });
        const { canVerifyProfile } = getSubscriptionFeatures(getUserActivePlan(subscriber));
        if (!canVerifyProfile) {
            return NextResponse.json(
                { error: "La verificación de identidad solo está disponible para usuarios Premium." },
                { status: 403 },
            );
        }
        const hasVerifiedProfile = await prisma.oficio.findFirst({
            where: { ownerId: authz.userId, verified: true },
            select: { id: true },
        });

        if (!hasVerifiedProfile) {
            return NextResponse.json({ error: "No verified profiles found to reuse." }, { status: 400 });
        }

        await prisma.oficio.update({
            where: { id: targetOficioId },
            data: { verified: true }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error reusing verification:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
