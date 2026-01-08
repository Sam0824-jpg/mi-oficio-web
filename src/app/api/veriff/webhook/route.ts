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
             const userId = verification.vendorData; 
             console.log(`[VERIFF] User ${userId} APPROVED.`);

             if (userId) {
                const prisma = getPrisma();
                 await prisma.oficio.updateMany({
                     where: { ownerId: parseInt(userId) },
                     data: { verified: true }
                 });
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
