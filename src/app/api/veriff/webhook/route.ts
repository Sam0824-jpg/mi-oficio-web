import { NextResponse } from "next/server";
import crypto from "crypto";
import { getPrisma } from "@/lib/prisma";

// Veriff firma el cuerpo crudo de la petición. Hay que verificar sobre el texto
// original: reserializar con JSON.stringify cambia el orden y el espaciado y la
// firma nunca coincidiría.
function isValidSignature(rawBody: string, signature: string | null, secret: string | undefined): boolean {
    if (!secret || !signature) return false;

    const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    const received = Buffer.from(signature.trim().toLowerCase(), "utf8");
    const computed = Buffer.from(expected, "utf8");

    if (received.length !== computed.length) return false;
    return crypto.timingSafeEqual(received, computed);
}

export async function POST(req: Request) {
    try {
        const rawBody = await req.text();
        const signature = req.headers.get("x-hmac-signature");

        if (!isValidSignature(rawBody, signature, process.env.VERIFF_SHARED_SECRET)) {
            console.warn("[VERIFF] Firma inválida o ausente. Petición rechazada.");
            return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
        }

        const body = JSON.parse(rawBody);
        const { verification } = body;

        if (!verification || verification.status !== "approved") {
            console.log(`[VERIFF] Decisión: ${verification?.status}`);
            return NextResponse.json({ status: "ok" });
        }

        const [userIdStr, oficioIdStr] = String(verification.vendorData || "").split(":");
        const userId = Number.parseInt(userIdStr, 10);
        const oficioId = oficioIdStr ? Number.parseInt(oficioIdStr, 10) : null;

        if (!Number.isInteger(userId)) {
            console.warn("[VERIFF] vendorData sin userId válido.");
            return NextResponse.json({ error: "vendorData inválido" }, { status: 400 });
        }

        const prisma = getPrisma();

        if (oficioId !== null && Number.isInteger(oficioId)) {
            // El ownerId en el where evita que una aprobación verifique el perfil de otro usuario.
            const updated = await prisma.oficio.updateMany({
                where: { id: oficioId, ownerId: userId },
                data: { verified: true }
            });

            if (updated.count === 0) {
                console.warn(`[VERIFF] El oficio ${oficioId} no pertenece al usuario ${userId}. Ignorado.`);
            } else {
                console.log(`[VERIFF] Aprobado para usuario ${userId}, oficio ${oficioId}`);
            }
        } else {
            // Compatibilidad con sesiones antiguas que solo guardaban el userId.
            await prisma.oficio.updateMany({
                where: { ownerId: userId },
                data: { verified: true }
            });
            console.log(`[VERIFF] Aprobado para usuario ${userId} (todos sus perfiles)`);
        }

        return NextResponse.json({ status: "ok" });

    } catch (error) {
        console.error("Veriff Webhook Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
