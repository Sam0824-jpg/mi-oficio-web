import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { upgradePlanBody } from "@/lib/schemas";

export async function POST(req: Request) {
    try {
        const authz = await requireUserId();
        if (!authz.ok) return authz.response;

        const parsed = parseBody(upgradePlanBody, await req.json());
        if (!parsed.ok) return parsed.response;
        const { planType } = parsed.data;

        const prisma = getPrisma();
        const user = await prisma.user.findUnique({
            where: { id: authz.userId },
            select: { id: true, role: true },
        });
        
        if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

        // Upate or Create subscription
        await prisma.subscription.upsert({
            where: {
                userId: user.id
            },
            update: {
                planType: planType,
                status: 'active',
                // FIX #5: Limpiar campos Stripe al bajar a plan gratuito
                cancelAtPeriodEnd: false,
                currentPeriodEnd: null,
            },
            create: {
                userId: user.id,
                planType: planType,
                status: 'active',
                cancelAtPeriodEnd: false,
            }
        });

        // Update User Role to OWNER if not already
        if (user.role !== 'OWNER') {
            await prisma.user.update({
                where: { id: user.id },
                data: { role: 'OWNER' }
            });
        }

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error("Error upgrading user:", error);
        return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
    }
}
