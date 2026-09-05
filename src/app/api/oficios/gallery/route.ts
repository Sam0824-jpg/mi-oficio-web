import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireOficioOwner, requireVerifiedUser } from "@/lib/auth";
import { isCloudinaryUrl } from "@/lib/media";
import { getUserActivePlan, getSubscriptionFeatures } from "@/lib/permissions";
import { parseBody } from "@/lib/parse-body";
import { galleryPhotoBody } from "@/lib/schemas";

export async function POST(req: Request) {
  try {
    const authz = await requireVerifiedUser();
    if (!authz.ok) return authz.response;

    const parsed = parseBody(galleryPhotoBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { url, oficioId, category } = parsed.data;

    if (!isCloudinaryUrl(url)) {
      return NextResponse.json({ error: "URL de imagen no válida" }, { status: 400 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: authz.userId },
      select: {
        subscriptions: {
          select: { planType: true, status: true, currentPeriodEnd: true },
        },
      },
    });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    let targetOficioId = oficioId;

    if (!targetOficioId) {
      const firstOficio = await prisma.oficio.findFirst({
        where: { ownerId: authz.userId },
        select: { id: true },
      });
      if (!firstOficio) return NextResponse.json({ error: "Oficio not found" }, { status: 404 });
      targetOficioId = firstOficio.id;
    } else {
      const owner = await requireOficioOwner(targetOficioId, authz.userId);
      if (!owner.ok) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const plan = getUserActivePlan(user);
    const features = getSubscriptionFeatures(plan);
    const hasGalleryPermission = features.canHaveGallery;

    if (!hasGalleryPermission) {
      return NextResponse.json({ error: "Tu plan no permite tener galería de imágenes." }, { status: 403 });
    }

    const currentCount = await prisma.foto.count({
      where: { oficioId: targetOficioId }
    });

    if (currentCount >= features.galleryLimit) {
      return NextResponse.json({
        error: `Límite de galería alcanzado (${features.galleryLimit} imágenes). Actualiza tu plan.`
      }, { status: 403 });
    }

    const fotoCategory = category === "MENU" || category === "CERTIFICATION" ? category : "WORK";

    const foto = await prisma.foto.create({
      data: {
        url,
        oficioId: targetOficioId,
        category: fotoCategory
      },
      select: { id: true, url: true, category: true },
    });

    return NextResponse.json(foto, { status: 201 });
  } catch (error) {
    console.error("Error adding photo:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const authz = await requireVerifiedUser();
    if (!authz.ok) return authz.response;

    const { searchParams } = new URL(req.url);
    const id = parseInt(searchParams.get("id") || "", 10);
    if (!Number.isFinite(id)) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    const prisma = getPrisma();
    const foto = await prisma.foto.findUnique({
      where: { id },
      select: { oficio: { select: { ownerId: true } } },
    });

    if (!foto) return NextResponse.json({ error: "Photo not found" }, { status: 404 });

    if (foto.oficio.ownerId !== authz.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.foto.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting photo:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
