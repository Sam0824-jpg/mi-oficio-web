import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

// Reverse geocode coordinates → localidad, estado via Nominatim
async function reverseGeocode(lat: number, lng: number): Promise<{ localidad: string; estado: string; pais: string } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=es`;
    const res = await fetch(url, { headers: { 'User-Agent': 'mi-oficio-web/1.0' } });
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data.address || {};
    const localidad = addr.city || addr.town || addr.municipality || addr.village || addr.county || null;
    const estado = addr.state || null;
    if (!localidad && !estado) return null;
    return { localidad: localidad || '', estado: estado || '', pais: addr.country || 'México' };
  } catch {
    return null;
  }
}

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
        catalog: true,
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
      // Devolver 404 en lugar de 403 para mitigar ataques IDOR de enumeración de recursos
      return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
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
    
    // Extract all potential fields
    const { 
        titulo, 
        descripcion, 
        telefono, 
        direccionText, 
        googleMapsUrl, // NEW FIELD
        facebook, 
        instagram, 
        whatsapp,
        logo, 
        schedule, 
        servicioDomicilio, 
        paymentMethods,
        factura,
        aceptaVales,
        categorySlugs,
        lat,
        lng,
        // Visibility flags
        reviewsVisible,
        showContact,
        showLocation,
        showSchedule,
        showSocial,
        showGallery,
        showCatalog,
        showOwnerName,
        catalog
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
      // Devolver 404 en lugar de 403 para mitigar ataques IDOR
      return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    // Prepare update data dynamic object
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: any = {};

    if (titulo !== undefined) updateData.titulo = titulo;
    if (descripcion !== undefined) updateData.descripcion = descripcion;
    if (telefono !== undefined) updateData.telefono = telefono;
    if (direccionText !== undefined) updateData.direccionText = direccionText;
    if (googleMapsUrl !== undefined) updateData.googleMapsUrl = googleMapsUrl;
    if (facebook !== undefined) updateData.facebook = facebook;
    if (instagram !== undefined) updateData.instagram = instagram;
    if (whatsapp !== undefined) updateData.whatsapp = whatsapp;
    if (logo !== undefined) updateData.logo = logo;
    if (schedule !== undefined) updateData.schedule = typeof schedule === 'string' ? schedule : JSON.stringify(schedule);
    if (servicioDomicilio !== undefined) updateData.servicioDomicilio = servicioDomicilio;
    if (paymentMethods !== undefined) updateData.paymentMethods = paymentMethods;
    if (factura !== undefined) updateData.factura = factura;
    if (aceptaVales !== undefined) updateData.aceptaVales = aceptaVales;
    
    // Visibility flags
    if (reviewsVisible !== undefined) updateData.reviewsVisible = reviewsVisible;
    if (showContact !== undefined) updateData.showContact = showContact;
    if (showLocation !== undefined) updateData.showLocation = showLocation;
    if (showSchedule !== undefined) updateData.showSchedule = showSchedule;
    if (showSocial !== undefined) updateData.showSocial = showSocial;
    if (showGallery !== undefined) updateData.showGallery = showGallery;
    if (showCatalog !== undefined) updateData.showCatalog = showCatalog;
    if (showOwnerName !== undefined) updateData.showOwnerName = showOwnerName;

    // Lat/Lng Logic
    let finalLat = existingOficio.latitud;
    let finalLng = existingOficio.longitud;
    let locationChanged = false;

    if (lat !== undefined) {
        finalLat = parseFloat(lat);
        locationChanged = true;
    }
    if (lng !== undefined) {
        finalLng = parseFloat(lng);
        locationChanged = true;
    }

    // Location only comes from GPS / map — reverse geocode to get localidad/estado
    if (locationChanged && finalLat && finalLng) {
        updateData.latitud = finalLat;
        updateData.longitud = finalLng;
        // Reverse geocode in background (non-blocking for the response)
        try {
            const geo = await reverseGeocode(finalLat, finalLng);
            if (geo) {
                updateData.localidad = geo.localidad;
                updateData.estado = geo.estado;
                updateData.pais = geo.pais;
            }
        } catch {
            // Silently fail — location coords are still saved
        }
    }

    // Category Logic
    if (Array.isArray(categorySlugs)) {
        updateData.categories = {
            set: [], // Disconnect old
            connect: categorySlugs.map((slug: string) => ({ slug })) // Connect new
        };
    }

    // Catalog Logic (Replace all)
    if (Array.isArray(catalog)) {
        updateData.catalog = {
            deleteMany: {}, // Clear existing
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            create: catalog.map((item: any) => ({
                name: item.name,
                price: 0, // Required by schema
                description: "",
                isProduct: false // Default
            }))
        };
    }

    const updatedOficio = await prisma.oficio.update({
        where: { id: oficioId },
        data: updateData,
        include: { categories: true }
    });

    return NextResponse.json(updatedOficio);

  } catch (error) {
    console.error("Error updating oficio:", error);
    // @ts-ignore
    return NextResponse.json({ error: `Error al actualizar: ${error.message || error}` }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await params;
    const oficioId = parseInt(id);
    const prisma = getPrisma();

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
        // Devolver 404 en lugar de 403 para mitigar ataques IDOR
        return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    // Delete related records manually to ensure no FK constraint errors
    await prisma.$transaction(async (tx) => {
        await tx.foto.deleteMany({ where: { oficioId } });
        await tx.review.deleteMany({ where: { oficioId } });
        await tx.catalogItem.deleteMany({ where: { oficioId } });
        await tx.serviceRequest.deleteMany({ where: { oficioId } });
        
        // Handle Vacantes and their Applications
        const vacantes = await tx.vacante.findMany({ where: { oficioId }, select: { id: true } });
        if (vacantes.length > 0) {
            const vacanteIds = vacantes.map(v => v.id);
            await tx.jobApplication.deleteMany({ where: { vacanteId: { in: vacanteIds } } });
            await tx.vacante.deleteMany({ where: { oficioId } });
        }

        // Finally delete the oficio
        await tx.oficio.delete({
            where: { id: oficioId }
        });
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error("Error deleting oficio:", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
