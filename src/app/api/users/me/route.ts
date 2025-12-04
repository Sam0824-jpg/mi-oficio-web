import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "SECRETO_DE_FALLBACK";

export async function GET(req: Request) {
  try {
    // 1. Obtener el token del header Authorization
    const authHeader = req.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "No autorizado. Token faltante o inválido." },
        { status: 401 }
      );
    }

    const token = authHeader.split(" ")[1];

    // 2. Verificar el token
    let decoded: { userId: number } | null = null;
    try {
      decoded = jwt.verify(token, JWT_SECRET) as { userId: number };
    } catch {
      return NextResponse.json(
        { error: "Token inválido o expirado." },
        { status: 401 }
      );
    }

    const userId = decoded.userId;

    // 3. Buscar usuario y datos relacionados
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: userId },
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
    // Si es OWNER, tomamos el primer oficio (asumiendo uno por ahora)
    const oficio = user.oficios.length > 0 ? user.oficios[0] : null;

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
      oficio: oficio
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
    // 1. Verificar autenticación
    const authHeader = req.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const token = authHeader.split(" ")[1];
    let decoded: { userId: number } | null = null;
    try {
      decoded = jwt.verify(token, JWT_SECRET) as { userId: number };
    } catch {
      return NextResponse.json({ error: "Token inválido" }, { status: 401 });
    }

    const userId = decoded.userId;
    const body = await req.json();
    const { descripcion, reviewsVisible, categorySlugs, showContact, showLocation, showSchedule, showSocial, showGallery } = body;

    if (descripcion === undefined && reviewsVisible === undefined && categorySlugs === undefined && showContact === undefined && showLocation === undefined && showSchedule === undefined && showSocial === undefined && showGallery === undefined) {
      return NextResponse.json({ error: "Datos requeridos" }, { status: 400 });
    }

    const prisma = getPrisma();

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
