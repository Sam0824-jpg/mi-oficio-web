import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

export async function GET() {
  try {
    const prisma = getPrisma();
    const categories = await prisma.category.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        group: true,
        _count: {
          select: { oficios: true },
        },
      },
      orderBy: {
        oficios: {
          _count: 'desc',
        },
      },
    });
    return NextResponse.json(categories);
  } catch (error) {
    console.error("Error fetching categories:", error);
    return NextResponse.json(
      { error: "Error al obtener categorías" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { name, group } = body;

        if (!name || !group) {
            return NextResponse.json({ error: "Nombre y grupo son requeridos" }, { status: 400 });
        }

        const prisma = getPrisma();
        
        // Generate slug
        const slug = name.toLowerCase()
            .trim()
            .replace(/á/g, 'a').replace(/é/g, 'e').replace(/í/g, 'i').replace(/ó/g, 'o').replace(/ú/g, 'u').replace(/ñ/g, 'n')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');

        // Check if exists
        const existing = await prisma.category.findUnique({ where: { slug } });
        if (existing) {
             return NextResponse.json(existing);
        }

        const newCategory = await prisma.category.create({
            data: {
                name,
                slug,
                group
            }
        });

        return NextResponse.json(newCategory);

    } catch (error) {
        console.error("Error creating category:", error);
        return NextResponse.json({ error: "Error al crear categoría" }, { status: 500 });
    }
}
