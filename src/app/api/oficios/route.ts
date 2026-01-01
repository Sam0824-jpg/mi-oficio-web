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
        categorySlugs,
        lat,
        lng,
        catalogItems
    } = body;

    if (!titulo || !telefono || (!categorySlugs || categorySlugs.length === 0)) {
        return NextResponse.json({ error: "Faltan datos obligatorios" }, { status: 400 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ 
        where: { email: session.user.email },
        include: { oficios: true }
    });

    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    
    // Auto-upgrade user to OWNER if they are adding their first oficio
    if (user.role === "USER") {
        await prisma.user.update({
            where: { id: user.id },
            data: { role: "OWNER" }
        });
    }
    // if (user.oficios.length > 0) return NextResponse.json({ error: "Ya tienes un oficio registrado" }, { status: 409 });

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
            // Create catalog items if present
            catalog: catalogItems && Array.isArray(catalogItems) && catalogItems.length > 0 ? {
                create: catalogItems.map((item: any) => ({
                    name: item.name,
                    price: item.price ? parseFloat(item.price) : 0,
                    description: item.description || "",
                    isProduct: false // Default to service/false for now, or infer?
                }))
            } : undefined
        }
    });

    return NextResponse.json(newOficio, { status: 201 });

  } catch (error) {
    console.error("Error creating oficio:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
