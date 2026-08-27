import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const prisma = getPrisma();
        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            include: { subscriptions: true }
        });

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        // Check Plan using shared logic
        const { getUserActivePlan, getSubscriptionFeatures } = await import("@/lib/permissions");
        const activePlanType = getUserActivePlan(user);
        const { canVerifyProfile } = getSubscriptionFeatures(activePlanType);

        // Only Premium users allowed
        if (!canVerifyProfile) {
            return NextResponse.json({ 
                error: "La verificación de identidad solo está disponible para usuarios Premium." 
            }, { status: 403 });
        }

        const body = await req.json().catch(() => ({}));
        const oficioId = body?.oficioId != null ? Number(body.oficioId) : null;

        // Sin esta comprobación se podía abrir una sesión de Veriff apuntando al
        // oficio de otro usuario y verificar su perfil con documentos propios.
        if (oficioId !== null) {
            if (!Number.isInteger(oficioId)) {
                return NextResponse.json({ error: "oficioId inválido" }, { status: 400 });
            }

            const owned = await prisma.oficio.findFirst({
                where: { id: oficioId, ownerId: user.id },
                select: { id: true }
            });

            if (!owned) {
                return NextResponse.json({ error: "Forbidden" }, { status: 403 });
            }
        }

        // Call Veriff API
        const veriffUrl = "https://stationapi.veriff.com/v1/sessions";
        const apiKey = process.env.VERIFF_API_KEY;
        if (!apiKey) {
            throw new Error("Veriff API Key is missing");
        }

        let appUrl = process.env.NEXT_PUBLIC_APP_URL;

        if (!appUrl) {
            if (process.env.VERCEL_URL) {
                appUrl = `https://${process.env.VERCEL_URL}`;
            } else {
                // Fallback for production if env vars fail
                appUrl = "https://fyne.mx"; 
            }
        }
        
        // Prevent localhost in production environment if somehow logic slips
        if (appUrl.includes("localhost") && process.env.NODE_ENV === "production") {
             appUrl = "https://fyne.mx";
        }


        const callbackUrl = `${appUrl}/profile`; // Redirect user back to profile after verification
        
        console.log("Veriff Callback URL:", callbackUrl); // Debug log

        // Store both UserID and OficioID in vendorData to know WHICH profile to verify
        // Format: "userId:oficioId"
        const vendorDataString = oficioId ? `${user.id}:${oficioId}` : user.id.toString();

        // Parse name safely
        const rawName = (user.name || "").trim();
        const parts = rawName.split(' ').filter(p => p.length > 0);
        const firstName = parts.length > 0 ? parts[0] : "Usuario";
        const lastName = parts.length > 1 ? parts.slice(1).join(' ') : "Oficio";

        const payload = {
            verification: {
                callback: callbackUrl,
                person: {
                    firstName: firstName, 
                    lastName: lastName 
                },
                vendorData: vendorDataString 
            }
        };

        const veriffRes = await fetch(veriffUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-AUTH-CLIENT": apiKey
            },
            body: JSON.stringify(payload)
        });

        const data = await veriffRes.json();

        if (!veriffRes.ok) {
            console.error("Veriff Payload:", JSON.stringify(payload));
            console.error("Veriff Error:", data);
            return NextResponse.json(
                { error: "No se pudo iniciar la verificación. Intenta más tarde." },
                { status: veriffRes.status }
            );
        }

        return NextResponse.json({ url: data.verification.url, id: data.verification.id });

    } catch (error: any) {
        console.error("Error creating Veriff session:", error);
        return NextResponse.json({ error: "Error al iniciar la verificación." }, { status: 500 });
    }
}
