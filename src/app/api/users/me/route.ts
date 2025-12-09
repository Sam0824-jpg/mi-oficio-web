import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "No autorizado." },
        { status: 401 }
      );
    }

    // 3. Buscar usuario y datos relacionados
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        // Incluir oficio si existe (relación inversa)
        // Nota: En el schema, la relación en User es 'oficios Oficio[]'
        // Pero si es OWNER, debería tener uno.
        oficios: {
          include: {
            categories: true,
            fotos: true,
            reviews: {
              include: {
                author: {
                  select: {
                    name: true
                  }
                }
              },
              orderBy: {
                createdAt: 'desc'
              }
            }
          }
        }
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }

    // Estructurar la respuesta
    // Devolvemos todos los oficios
    const oficios = user.oficios;
    const oficio = oficios.length > 0 ? oficios[0] : null; // Keep for backward compat if needed temporarily

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
      oficio: oficio, // Deprecated, use oficios
      oficios: oficios
    });

  } catch (error) {
    console.error("Error GET /api/users/me:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const body = await req.json();
    const { descripcion, reviewsVisible, categorySlugs, showContact, showLocation, showSchedule, showSocial, showGallery } = body;

    if (descripcion === undefined && reviewsVisible === undefined && categorySlugs === undefined && showContact === undefined && showLocation === undefined && showSchedule === undefined && showSocial === undefined && showGallery === undefined) {
      return NextResponse.json({ error: "Datos requeridos" }, { status: 400 });
    }

    const prisma = getPrisma();
    
    // Get user ID from DB to be safe
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    
    const userId = user.id;


    // 2. Buscar el oficio del usuario
    const userOficio = await prisma.oficio.findFirst({
      where: { ownerId: userId }
    });

    if (!userOficio) {
      return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    // 3. Actualizar datos
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dataToUpdate: any = {};
    if (descripcion !== undefined) dataToUpdate.descripcion = descripcion;
    if (reviewsVisible !== undefined) dataToUpdate.reviewsVisible = reviewsVisible;
    if (showContact !== undefined) dataToUpdate.showContact = showContact;
    if (showLocation !== undefined) dataToUpdate.showLocation = showLocation;
    if (showSchedule !== undefined) dataToUpdate.showSchedule = showSchedule;
    if (showSocial !== undefined) dataToUpdate.showSocial = showSocial;
    if (showGallery !== undefined) dataToUpdate.showGallery = showGallery;
    if (body.paymentMethods !== undefined) dataToUpdate.paymentMethods = body.paymentMethods;

    if (categorySlugs !== undefined) {
        dataToUpdate.categories = {
            set: categorySlugs.map((slug: string) => ({ slug }))
        };
    }

    const updatedOficio = await prisma.oficio.update({
      where: { id: userOficio.id },
      data: dataToUpdate
    });

    return NextResponse.json(updatedOficio);

  } catch (error) {
    console.error("Error PUT /api/users/me:", error);
    return NextResponse.json(
      { error: "Error al actualizar perfil" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const prisma = getPrisma();
    
    // Get user ID
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

    await prisma.user.delete({
      where: { id: user.id }
    });

    return NextResponse.json({ message: "Cuenta eliminada exitosamente" });

  } catch (error) {
    console.error("Error DELETE /api/users/me:", error);
    return NextResponse.json(
      { error: "Error al eliminar cuenta" },
      { status: 500 }
    );
  }
}
