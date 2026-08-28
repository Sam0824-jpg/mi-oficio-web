import { NextResponse } from "next/server";
import { requireUserId, requireOficioOwner } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { getUserActivePlan, getSubscriptionFeatures } from "@/lib/permissions";
import { parseBody } from "@/lib/parse-body";
import { veriffSessionBody } from "@/lib/schemas";

export async function POST(req: Request) {
    try {
        const authz = await requireUserId();
        if (!authz.ok) return authz.response;

        const prisma = getPrisma();
        const user = await prisma.user.findUnique({
            where: { id: authz.userId },
            select: {
                id: true,
                name: true,
                subscriptions: {
                    select: { planType: true, status: true, currentPeriodEnd: true },
                },
            },
        });

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        const activePlanType = getUserActivePlan(user);
        const { canVerifyProfile } = getSubscriptionFeatures(activePlanType);

        if (!canVerifyProfile) {
            return NextResponse.json({ 
                error: "La verificación de identidad solo está disponible para usuarios Premium." 
            }, { status: 403 });
        }

        const parsed = parseBody(veriffSessionBody, await req.json().catch(() => ({})));
        if (!parsed.ok) return parsed.response;
        const oficioId = parsed.data.oficioId ?? null;

        if (oficioId != null) {
            const owner = await requireOficioOwner(oficioId, authz.userId);
            if (!owner.ok) {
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
