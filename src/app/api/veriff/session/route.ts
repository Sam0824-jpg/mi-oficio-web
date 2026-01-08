import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";

export async function POST() {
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

        // Check Plan
        const activeSub = user.subscriptions.find(s => s.status === 'active');
        const plan = activeSub?.planType || 'PROFESSIONAL_FREE';

        // Only Premium users allowed
        if (plan !== 'PROFESSIONAL_PREMIUM') {
            return NextResponse.json({ 
                error: "La verificación de identidad solo está disponible para usuarios Premium." 
            }, { status: 403 });
        }

        // Call Veriff API
        const veriffUrl = "https://stationapi.veriff.com/v1/sessions";
        const apiKey = process.env.VERIFF_API_KEY;
        if (!apiKey) {
            throw new Error("Veriff API Key is missing");
        }

        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
        // Veriff requires HTTPS for callbacks. If on localhost (http), use a placeholder to allow session creation.
        // Note: Webhooks won't work locally without ngrok, but this unblocks the UI flow.
        const callbackUrl = appUrl.includes("http://localhost") 
            ? "https://example.com/api/veriff/webhook" 
            : `${appUrl}/api/veriff/webhook`;

        const veriffRes = await fetch(veriffUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-AUTH-CLIENT": apiKey
            },
            body: JSON.stringify({
                verification: {
                    callback: callbackUrl,
                    person: {
                        firstName: user.name ? user.name.split(' ')[0] : 'Usuario', 
                        lastName: user.name && user.name.includes(' ') ? user.name.split(' ').slice(1).join(' ') : 'Oficio' 
                    },
                    vendorData: user.id.toString() 
                }
            })
        });

        if (!veriffRes.ok) {
            const errorText = await veriffRes.text();
            console.error("Veriff Application Error:", errorText);
            throw new Error(`Veriff Error: ${veriffRes.status}`);
        }

        const data = await veriffRes.json();
        return NextResponse.json({ url: data.verification.url, id: data.verification.id });

    } catch (error: any) {
        console.error("Error creating Veriff session:", error);
        return NextResponse.json({ error: `Error: ${error.message}` }, { status: 500 });
    }
}
