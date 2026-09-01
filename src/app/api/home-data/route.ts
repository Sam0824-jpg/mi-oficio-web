import { NextResponse } from 'next/server';
import { getPrisma } from '@/lib/prisma';

export async function GET() {
  const prisma = getPrisma();

  try {
    const categories = await prisma.category.findMany({
      select: {
        slug: true,
        name: true,
        _count: {
          select: { oficios: true }
        }
      },
      orderBy: {
        name: 'asc'
      }
    });

    const formattedCategories = categories.map(cat => ({
      slug: cat.slug,
      nombre: cat.name,
      cantidad: cat._count.oficios
    }));

    return NextResponse.json({ categories: formattedCategories });
  } catch (error) {
    console.error("Error fetching home data:", error);
    return NextResponse.json({ error: "Error fetching data" }, { status: 500 });
  }
}
