import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { geocodeAddress } from "@/lib/geocoding";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const body = await req.json();
    const { 
        titulo, 
        descripcion, 
        telefono, 
        direccionText, 
        googleMapsUrl, // NEW FIELD
        facebook, 
        instagram, 
        logo, 
        schedule, 
        servicioDomicilio, 
        paymentMethods,
        factura,
        aceptaVales,
        categorySlugs,
        lat,
        lng,
        catalogItems,
        catalog, // Add this to match frontend
        galleryImages // New field for gallery
    } = body;

    // Relaxed validation: Allow empty submissions as per user request
    // if (!titulo || !telefono || (!categorySlugs || categorySlugs.length === 0)) {
    //     return NextResponse.json({ error: "Faltan datos obligatorios" }, { status: 400 });
    // }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ 
        where: { email: session.user.email },
        include: { 
            oficios: true,
            subscriptions: true // Include subscriptions
        }
    });

    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    
    // --- SUBSCRIPTION CHECK ---
    const { getUserActivePlan, getSubscriptionFeatures } = await import("@/lib/permissions");
    const plan = getUserActivePlan(user);
    const features = getSubscriptionFeatures(plan);

    // Casting to any to handle union type property access error during build
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const maxOficios = (features as any).maxOficios ?? 1;

    if (maxOficios <= user.oficios.length) {
         return NextResponse.json({ 
            error: `Has alcanzado el límite de ${maxOficios} perfiles de oficio de tu plan.` 
        }, { status: 403 });
    }

    if (categorySlugs.includes('mi-mercadito') && !features.mercaditoEnabled) {
        return NextResponse.json({
            error: "Para crear un perfil de 'Mi Mercadito' necesitas la Suscripción Premium."
        }, { status: 403 });
    }
    // ---------------------------

    // Auto-upgrade user to OWNER if they are adding their first oficio
    if (user.role === "USER") {
        await prisma.user.update({
            where: { id: user.id },
            data: { role: "OWNER" }
        });
    }

    let finalLat = lat ? parseFloat(lat) : null;
    let finalLng = lng ? parseFloat(lng) : null;

    if ((!finalLat || !finalLng) && direccionText) {
        const coords = await geocodeAddress(direccionText);
        if (coords) {
            finalLat = coords.lat;
            finalLng = coords.lng;
        }
    }

    const newOficio = await prisma.oficio.create({
        data: {
            titulo,
            descripcion: descripcion || `Servicios de ${titulo}`,
            telefono,
        direccionText, 
        googleMapsUrl, // NEW FIELD
        facebook,
            instagram,
            logo,
            latitud: finalLat,
            longitud: finalLng,
            owner: { connect: { id: user.id } },
            categories: {
                connect: categorySlugs.map((slug: string) => ({ slug }))
            },
            schedule: schedule ? JSON.stringify(schedule) : null,
            servicioDomicilio: servicioDomicilio || false,
            paymentMethods: paymentMethods || [],
            factura: factura || false,
            aceptaVales: aceptaVales || false,
            // Create catalog items if present
            catalog: (catalog || catalogItems) && Array.isArray((catalog || catalogItems)) && (catalog || catalogItems).length > 0 ? {
                create: (catalog || catalogItems).map((item: any) => ({
                    name: item.name,
                    price: item.price ? parseFloat(item.price) : 0,
                    description: item.description || "",
                    isProduct: false // Default to service/false for now, or infer?
                }))
            } : undefined,
            // Create gallery images if present
            fotos: galleryImages && Array.isArray(galleryImages) && galleryImages.length > 0 ? {
                create: galleryImages.map((url: string) => ({ url }))
            } : undefined
        }
    });

    return NextResponse.json(newOficio, { status: 201 });

  } catch (error) {
    console.error("Error creating oficio:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
