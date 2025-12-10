import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { geocodeAddress } from "@/lib/geocoding";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await params;
    const prisma = getPrisma();
    const oficioId = parseInt(id);

    const oficio = await prisma.oficio.findUnique({
      where: { id: oficioId },
      include: {
        categories: true,
      }
    });

    if (!oficio) {
      return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    // Verify ownership
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user || oficio.ownerId !== user.id) {
      return NextResponse.json({ error: "No tienes permiso para ver este oficio" }, { status: 403 });
    }

    return NextResponse.json(oficio);

  } catch (error) {
    console.error("Error fetching oficio:", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { 
        titulo, 
        descripcion, 
        telefono, 
        direccionText, 
        facebook, 
        instagram, 
        logo, 
        schedule, 
        servicioDomicilio, 
        paymentMethods,
        categorySlugs,
        lat,
        lng
    } = body;

    const prisma = getPrisma();
    const oficioId = parseInt(id);

    // Verify ownership
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    const existingOficio = await prisma.oficio.findUnique({
      where: { id: oficioId }
    });

    if (!existingOficio) {
      return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    if (!user || existingOficio.ownerId !== user.id) {
      return NextResponse.json({ error: "No tienes permiso para editar este oficio" }, { status: 403 });
    }

    let finalLat = lat ? parseFloat(lat) : existingOficio.latitud;
    let finalLng = lng ? parseFloat(lng) : existingOficio.longitud;

    // Only geocode if address changed and no coords provided, or if user explicitly cleared coords?
    // For now, if address changed and coords are not provided in body, try to geocode.
    // But usually the frontend sends the current state.
    
    if (direccionText !== existingOficio.direccionText && (!lat || !lng)) {
         const coords = await geocodeAddress(direccionText);
         if (coords) {
             finalLat = coords.lat;
             finalLng = coords.lng;
         }
    }

    const updatedOficio = await prisma.oficio.update({
        where: { id: oficioId },
        data: {
            titulo,
            descripcion,
            telefono,
            direccionText,
            facebook,
            instagram,
            logo,
            latitud: finalLat,
            longitud: finalLng,
            categories: {
                set: [], // Clear existing
                connect: categorySlugs.map((slug: string) => ({ slug })) // Connect new
            },
            schedule: schedule ? JSON.stringify(schedule) : null,
            servicioDomicilio: servicioDomicilio,
            paymentMethods: paymentMethods || []
        }
    });

    return NextResponse.json(updatedOficio);

  } catch (error) {
    console.error("Error updating oficio:", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
