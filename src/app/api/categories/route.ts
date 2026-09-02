import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { createCategoryBody } from "@/lib/schemas";
import { isUniqueConstraintError } from "@/lib/prisma-error";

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
        const authz = await requireUserId();
        if (!authz.ok) return authz.response;

        const parsed = parseBody(createCategoryBody, await request.json());
        if (!parsed.ok) return parsed.response;
        const { name, group } = parsed.data;

        const prisma = getPrisma();
        const actor = await prisma.user.findUnique({
            where: { id: authz.userId },
            select: {
                role: true,
                subscriptions: { select: { planType: true, status: true } },
            },
        });
        const paidOrTrial = actor?.subscriptions.some(
            (s) =>
                (s.status === "active" || s.status === "trialing") &&
                s.planType !== "PROFESSIONAL_FREE" &&
                s.planType !== "MERCADITO_FREE"
        );
        if (actor?.role !== "OWNER" && !paidOrTrial) {
            return NextResponse.json({ error: "No tienes permiso" }, { status: 403 });
        }
        
        // Generate slug
        const slug = name.toLowerCase()
            .trim()
            .replace(/á/g, 'a').replace(/é/g, 'e').replace(/í/g, 'i').replace(/ó/g, 'o').replace(/ú/g, 'u').replace(/ñ/g, 'n')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');

        // Check if exists
        const categorySelect = {
            id: true,
            name: true,
            slug: true,
            group: true,
        } as const;

        const existing = await prisma.category.findUnique({
            where: { slug },
            select: categorySelect,
        });
        if (existing) {
             return NextResponse.json(existing);
        }

        try {
            const newCategory = await prisma.category.create({
                data: {
                    name,
                    slug,
                    group
                },
                select: categorySelect,
            });
            return NextResponse.json(newCategory);
        } catch (error) {
            if (!isUniqueConstraintError(error)) throw error;
            const raced = await prisma.category.findUnique({
                where: { slug },
                select: categorySelect,
            });
            if (raced) return NextResponse.json(raced);
            throw error;
        }

    } catch (error) {
        console.error("Error creating category:", error);
        return NextResponse.json({ error: "Error al crear categoría" }, { status: 500 });
    }
}
