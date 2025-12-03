import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = parseInt(id);

    if (isNaN(userId)) {
      return NextResponse.json(
        { error: "ID de usuario inválido." },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true, // Considerar si mostrar email es seguro/deseado
        role: true,
        createdAt: true,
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
    const oficio = user.oficios.length > 0 ? user.oficios[0] : null;

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        // email: user.email, // Omitimos email por privacidad en perfil público por ahora
        role: user.role,
        createdAt: user.createdAt,
      },
      oficio: oficio
    });

  } catch (error) {
    console.error("Error GET /api/users/[id]:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 }
    );
  }
}
