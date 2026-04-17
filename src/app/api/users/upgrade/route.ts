import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: "No autorizado" }, { status: 401 });
        }

        const { planType } = await req.json();

        if (!planType) {
            return NextResponse.json({ error: "Tipo de plan requerido" }, { status: 400 });
        }

        // Only allow free plans here. Paid plans go through Stripe.
        if (planType !== "PROFESSIONAL_FREE" && planType !== "MERCADITO_FREE") {
            return NextResponse.json({ error: "Este endpoint es solo para planes gratuitos." }, { status: 400 });
        }

        const prisma = getPrisma();
        const user = await prisma.user.findUnique({ where: { email: session.user.email } });
        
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
