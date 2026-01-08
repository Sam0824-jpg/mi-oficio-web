
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { targetOficioId } = body;

        if (!targetOficioId) {
             return NextResponse.json({ error: "Missing Target Oficio ID" }, { status: 400 });
        }

        const prisma = getPrisma();
        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            include: { oficios: true } // Fetch all oficios
        });

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        // 1. Verify User Owns the Target Oficio
        const targetOficio = user.oficios.find(o => o.id === targetOficioId);
        if (!targetOficio) {
             return NextResponse.json({ error: "Oficio not found or not owned by user" }, { status: 404 });
        }

        // 2. Verify User Has ANY Verified Profile (Source of Truth)
        const hasVerifiedProfile = user.oficios.some(o => (o as any).verified === true);
        
        if (!hasVerifiedProfile) {
             return NextResponse.json({ error: "No verified profiles found to reuse." }, { status: 400 });
        }

        // 3. Apply Verification to Target
        await prisma.oficio.update({
            where: { id: targetOficioId },
            data: { verified: true } as any
        });

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error("Error reusing verification:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
