import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireOnboardedUser, requireUserId } from "@/lib/auth";
import { reverseGeocode } from "@/lib/geocode";
import { getUserActivePlan, getSubscriptionFeatures } from "@/lib/permissions";
import { parseBody } from "@/lib/parse-body";
import { updateOficioBody } from "@/lib/schemas";
import { isCloudinaryUrl } from "@/lib/media";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;

    const { id } = await params;
    const oficioId = parseInt(id, 10);
    if (!Number.isFinite(oficioId)) {
      return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    const prisma = getPrisma();
    const oficio = await prisma.oficio.findUnique({
      where: { id: oficioId },
      select: {
        ownerId: true,
        titulo: true,
        descripcion: true,
        logo: true,
        telefono: true,
        direccionText: true,
        googleMapsUrl: true,
        facebook: true,
        instagram: true,
        whatsapp: true,
        latitud: true,
        longitud: true,
        localidad: true,
        estado: true,
        schedule: true,
        servicioDomicilio: true,
        paymentMethods: true,
        factura: true,
        aceptaVales: true,
        reviewsVisible: true,
        showOwnerName: true,
        showContact: true,
        showLocation: true,
        showSchedule: true,
        showSocial: true,
        showGallery: true,
        showCatalog: true,
        categories: { select: { slug: true } },
        catalog: { where: { isProduct: false }, select: { id: true, name: true } },
        fotos: {
          select: { id: true, url: true, category: true },
          orderBy: { id: "desc" },
        },
      },
    });

    if (!oficio || oficio.ownerId !== authz.userId) {
      return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    const { ownerId: _ownerId, ...payload } = oficio;
    return NextResponse.json(payload);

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
    const authz = await requireOnboardedUser();
    if (!authz.ok) return authz.response;

    const { id } = await params;
    const oficioId = parseInt(id, 10);
    if (!Number.isFinite(oficioId)) {
      return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    const parsed = parseBody(updateOficioBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;

    if (body.logo && !isCloudinaryUrl(body.logo)) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    const prisma = getPrisma();
    const existingOficio = await prisma.oficio.findUnique({
      where: { id: oficioId },
      select: { ownerId: true, latitud: true, longitud: true },
    });

    if (!existingOficio || existingOficio.ownerId !== authz.userId) {
      return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    const user = await prisma.user.findUnique({
      where: { id: authz.userId },
      select: {
        subscriptions: {
          select: { planType: true, status: true, currentPeriodEnd: true },
        },
      },
    });
    const features = getSubscriptionFeatures(getUserActivePlan(user));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: any = {};

    if (body.titulo !== undefined && body.titulo !== null) updateData.titulo = body.titulo;
    if (body.descripcion !== undefined && body.descripcion !== null) updateData.descripcion = body.descripcion;
    if (body.telefono !== undefined) updateData.telefono = body.telefono;
    if (body.direccionText !== undefined) updateData.direccionText = body.direccionText;
    if (body.googleMapsUrl !== undefined) updateData.googleMapsUrl = body.googleMapsUrl;
    if (body.facebook !== undefined) updateData.facebook = body.facebook;
    if (body.instagram !== undefined) updateData.instagram = body.instagram;
    if (body.whatsapp !== undefined) updateData.whatsapp = body.whatsapp;
    if (body.logo !== undefined) updateData.logo = body.logo || null;
    if (body.schedule !== undefined && body.schedule !== null) {
      updateData.schedule = typeof body.schedule === "string" ? body.schedule : JSON.stringify(body.schedule);
    }
    if (body.servicioDomicilio !== undefined && body.servicioDomicilio !== null) {
      updateData.servicioDomicilio = body.servicioDomicilio;
    }
    if (body.paymentMethods !== undefined && body.paymentMethods !== null) {
      updateData.paymentMethods = body.paymentMethods;
    }
    if (body.factura !== undefined && body.factura !== null) updateData.factura = body.factura;
    if (body.aceptaVales !== undefined && body.aceptaVales !== null) updateData.aceptaVales = body.aceptaVales;
    if (body.reviewsVisible !== undefined && body.reviewsVisible !== null) updateData.reviewsVisible = body.reviewsVisible;
    if (body.showContact !== undefined && body.showContact !== null) updateData.showContact = body.showContact;
    if (body.showLocation !== undefined && body.showLocation !== null) updateData.showLocation = body.showLocation;
    if (body.showSchedule !== undefined && body.showSchedule !== null) updateData.showSchedule = body.showSchedule;
    if (body.showSocial !== undefined && body.showSocial !== null) updateData.showSocial = body.showSocial;
    if (body.showGallery !== undefined && body.showGallery !== null) updateData.showGallery = body.showGallery;
    if (body.showCatalog !== undefined && body.showCatalog !== null) updateData.showCatalog = body.showCatalog;
    if (body.showOwnerName !== undefined && body.showOwnerName !== null) updateData.showOwnerName = body.showOwnerName;

    let finalLat = existingOficio.latitud;
    let finalLng = existingOficio.longitud;
    let locationChanged = false;

    if (body.lat !== undefined) {
      finalLat = body.lat ?? null;
      locationChanged = true;
    }
    if (body.lng !== undefined) {
      finalLng = body.lng ?? null;
      locationChanged = true;
    }

    if (locationChanged && finalLat && finalLng) {
      updateData.latitud = finalLat;
      updateData.longitud = finalLng;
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

    if (body.categorySlugs) {
      const slugs = body.categorySlugs.slice(0, features.maxCategories);
      updateData.categories = {
        set: [],
        connect: slugs.map((slug) => ({ slug }))
      };
    }

    const updatedOficio = await prisma.oficio.update({
      where: { id: oficioId },
      data: updateData,
      select: {
        id: true,
        titulo: true,
        descripcion: true,
        logo: true,
        telefono: true,
        direccionText: true,
        googleMapsUrl: true,
        facebook: true,
        instagram: true,
        whatsapp: true,
        latitud: true,
        longitud: true,
        localidad: true,
        estado: true,
        schedule: true,
        servicioDomicilio: true,
        paymentMethods: true,
        factura: true,
        aceptaVales: true,
        reviewsVisible: true,
        showOwnerName: true,
        showContact: true,
        showLocation: true,
        showSchedule: true,
        showSocial: true,
        showGallery: true,
        showCatalog: true,
        categories: { select: { slug: true } },
        catalog: { where: { isProduct: false }, select: { id: true, name: true } },
      },
    });

    if (body.catalog !== undefined && body.catalog !== null) {
      const names = [...new Set(body.catalog.map((item) => item.name.trim()).filter(Boolean))]
        .slice(0, features.maxProducts);

      const existingKeywords = await prisma.catalogItem.findMany({
        where: { oficioId, isProduct: false },
        select: { id: true, name: true },
      });

      const keepNames = new Set(names);
      const idsToDelete = existingKeywords.filter((k) => !keepNames.has(k.name)).map((k) => k.id);
      if (idsToDelete.length > 0) {
        await prisma.catalogItem.deleteMany({ where: { id: { in: idsToDelete } } });
      }

      const existingNames = new Set(
        existingKeywords.filter((k) => keepNames.has(k.name)).map((k) => k.name)
      );
      const toCreate = names.filter((name) => !existingNames.has(name));
      if (toCreate.length > 0) {
        await prisma.catalogItem.createMany({
          data: toCreate.map((name) => ({
            oficioId,
            name,
            price: 0,
            description: "",
            isProduct: false,
          })),
        });
      }

      const catalog = await prisma.catalogItem.findMany({
        where: { oficioId, isProduct: false },
        select: { id: true, name: true },
      });
      return NextResponse.json({ ...updatedOficio, catalog });
    }

    return NextResponse.json(updatedOficio);

  } catch (error) {
    console.error("Error updating oficio:", error);
    return NextResponse.json({ error: "Error al actualizar" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authz = await requireOnboardedUser();
    if (!authz.ok) return authz.response;

    const { id } = await params;
    const oficioId = parseInt(id, 10);
    if (!Number.isFinite(oficioId)) {
      return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    const prisma = getPrisma();
    const existingOficio = await prisma.oficio.findUnique({
      where: { id: oficioId },
      select: { ownerId: true },
    });

    if (!existingOficio || existingOficio.ownerId !== authz.userId) {
      return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.foto.deleteMany({ where: { oficioId } });
      await tx.review.deleteMany({ where: { oficioId } });
      await tx.catalogItem.deleteMany({ where: { oficioId } });
      await tx.serviceRequest.deleteMany({ where: { oficioId } });

      await tx.jobApplication.deleteMany({ where: { vacante: { oficioId } } });
      await tx.savedVacante.deleteMany({ where: { vacante: { oficioId } } });
      await tx.vacante.deleteMany({ where: { oficioId } });

      await tx.conversation.deleteMany({ where: { oficioId } });
      await tx.savedPost.deleteMany({ where: { post: { oficioId } } });
      await tx.post.deleteMany({ where: { oficioId } });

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
