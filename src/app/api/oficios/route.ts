import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireVerifiedUser } from "@/lib/auth";
import { reverseGeocode } from "@/lib/geocode";
import { getUserActivePlan, getSubscriptionFeatures } from "@/lib/permissions";
import { parseBody } from "@/lib/parse-body";
import { createOficioBody } from "@/lib/schemas";
import { isCloudinaryUrl } from "@/lib/media";
import { normalizeCatalogPrice } from "@/lib/catalog-price";

export async function POST(req: Request) {
  try {
    const authz = await requireVerifiedUser();
    if (!authz.ok) return authz.response;

    const parsed = parseBody(createOficioBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;

    if (body.logo && !isCloudinaryUrl(body.logo)) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: authz.userId },
      select: {
        id: true,
        role: true,
        oficios: { select: { id: true } },
        subscriptions: {
          select: { planType: true, status: true, currentPeriodEnd: true },
        },
      },
    });

    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

    const plan = getUserActivePlan(user);
    const features = getSubscriptionFeatures(plan);
    const maxOficios = features.maxOficios ?? 1;

    if (maxOficios <= user.oficios.length) {
      return NextResponse.json({
        error: `Has alcanzado el límite de ${maxOficios} perfiles de oficio de tu plan.`
      }, { status: 403 });
    }

    if (user.role !== "OWNER") {
      return NextResponse.json({
        error: "Solo una cuenta de profesional puede registrar un oficio.",
      }, { status: 403 });
    }

    const finalLat = body.lat ?? null;
    const finalLng = body.lng ?? null;

    let geoLocalidad: string | null = null;
    let geoEstado: string | null = null;
    let geoPais: string | null = null;
    if (finalLat && finalLng) {
      try {
        const geo = await reverseGeocode(finalLat, finalLng);
        if (geo) {
          geoLocalidad = geo.localidad;
          geoEstado = geo.estado;
          geoPais = geo.pais;
        }
      } catch { /* coords still saved */ }
    }

    const titulo = body.titulo?.trim() || "Sin Título";
    const slugs = (body.categorySlugs ?? []).slice(0, features.maxCategories);
    const rawCatalog = body.catalog ?? body.catalogItems ?? [];
    const catalog = rawCatalog.slice(0, features.maxProducts);
    const galleryLimit = features.canHaveGallery ? features.galleryLimit : 0;
    const galleryImages = (body.galleryImages ?? [])
      .filter(isCloudinaryUrl)
      .slice(0, galleryLimit);

    const newOficio = await prisma.oficio.create({
      data: {
        titulo,
        descripcion: body.descripcion || `Servicios de ${titulo}`,
        telefono: body.telefono,
        direccionText: body.direccionText,
        googleMapsUrl: body.googleMapsUrl,
        facebook: body.facebook,
        instagram: body.instagram,
        whatsapp: body.whatsapp,
        logo: body.logo || null,
        latitud: finalLat,
        longitud: finalLng,
        localidad: geoLocalidad,
        estado: geoEstado,
        pais: geoPais,
        owner: { connect: { id: user.id } },
        categories: {
          connect: slugs.map((slug) => ({ slug }))
        },
        schedule: body.schedule ? JSON.stringify(body.schedule) : null,
        servicioDomicilio: body.servicioDomicilio || false,
        paymentMethods: body.paymentMethods || [],
        factura: body.factura || false,
        aceptaVales: body.aceptaVales || false,
        reviewsVisible: body.reviewsVisible ?? true,
        showContact: body.showContact ?? true,
        showLocation: body.showLocation ?? true,
        showSchedule: body.showSchedule ?? true,
        showSocial: body.showSocial ?? true,
        showGallery: body.showGallery ?? true,
        showCatalog: body.showCatalog ?? true,
        showOwnerName: body.showOwnerName ?? true,
        catalog: catalog.length > 0 ? {
          create: catalog.map((item) => ({
            name: item.name,
            price: normalizeCatalogPrice(item.price),
            description: item.description || "",
            imageUrl: isCloudinaryUrl(item.imageUrl) ? item.imageUrl : null,
            isProduct: false
          }))
        } : undefined,
        fotos: galleryImages.length > 0 ? {
          create: galleryImages.map((url) => ({ url }))
        } : undefined
      },
      select: { id: true },
    });

    return NextResponse.json(newOficio, { status: 201 });

  } catch (error) {
    console.error("Error creating oficio:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
