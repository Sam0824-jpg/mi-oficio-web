import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireVerifiedUser } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { createCategoryBody } from "@/lib/schemas";
import { isUniqueConstraintError } from "@/lib/prisma-error";
import { checkRequestLimit } from "@/lib/rate-limit";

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
        const authz = await requireVerifiedUser();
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

        // Añadir un oficio que falta es una función buscada ("ayúdanos a crecer"),
        // así que no se cierra la puerta: se acota. Sin límite, cualquiera que se
        // registre podía escribir sin freno en la taxonomía global, que alimenta
        // la búsqueda y el alta de perfiles.
        const quota = await checkRequestLimit(`category-create:${authz.userId}`, 3, 60 * 60 * 1000);
        if (!quota.success) {
            return NextResponse.json(
                { error: "Has agregado varios servicios seguidos. Inténtalo más tarde." },
                { status: 429, headers: { "Retry-After": String(quota.retryAfterSeconds ?? 3600) } }
            );
        }

        // El grupo debe ser uno de los que ya existen. El desplegable del cliente
        // solo ofrece esos, pero el servidor aceptaba cualquier cadena, y un grupo
        // nuevo crea una sección entera en la navegación de categorías.
        const knownGroups = await prisma.category.findMany({
            distinct: ["group"],
            select: { group: true },
        });
        if (!knownGroups.some((c) => c.group === group)) {
            return NextResponse.json(
                { error: "El grupo indicado no existe." },
                { status: 400 }
            );
        }

        const slug = name
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');

        // Un nombre sin una sola letra ni número (solo signos o emoji) produce un
        // slug vacío, que además chocaría con cualquier otro igual de vacío.
        if (!slug) {
            return NextResponse.json(
                { error: "El nombre del servicio no es válido." },
                { status: 400 }
            );
        }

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
