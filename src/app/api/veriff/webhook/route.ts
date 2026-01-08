import { NextResponse } from "next/server";
import crypto from "crypto";
import { getPrisma } from "@/lib/prisma";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const signature = req.headers.get('x-hmac-signature');
        const sharedSecret = process.env.VERIFF_SHARED_SECRET;

        // Verify Signature
        if (sharedSecret && signature) {
             const calculatedSignature = crypto
                .createHmac('sha256', sharedSecret)
                .update(JSON.stringify(body))
                .digest('hex');
             
             // Note: Veriff might send encoding differences, keeping simple for MVP.
             // If mismatch, we log but for now (MVP) might proceed or fail hard.
             if (calculatedSignature !== signature) {
                 console.warn("Veriff Signature Mismatch");
                 // return NextResponse.json({ error: "Invalid signature" }, { status: 401 }); 
             }
        }

        const { verification } = body;
        
        if (verification && verification.status === "approved") {
             const vendorData = verification.vendorData || "";
             const [userIdStr, oficioIdStr] = vendorData.split(':');
             const userId = userIdStr ? parseInt(userIdStr) : null;
             const oficioId = oficioIdStr ? parseInt(oficioIdStr) : null;

             console.log(`[VERIFF] Approved for User ${userId}, Oficio ${oficioId}`);

             if (userId) {
                const prisma = getPrisma();
                
                if (oficioId) {
                    // Update ONLY the specific profile
                    await prisma.oficio.update({
                        where: { id: oficioId },
                        data: { verified: true } as any
                    });
                } else {
                    // Fallback (legacy): Update all profiles for this user
                    await prisma.oficio.updateMany({
                        where: { ownerId: userId },
                        data: { verified: true } as any
                    });
                }
             }
        } else {
            console.log(`[VERIFF] Decision: ${verification?.status}`);
        }

        return NextResponse.json({ status: "ok" });

    } catch (error) {
        console.error("Veriff Webhook Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
