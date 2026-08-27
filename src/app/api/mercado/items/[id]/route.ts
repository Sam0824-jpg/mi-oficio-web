import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: "No autorizado" }, { status: 401 });
        }

        const { id: idStr } = await params;
        const id = parseInt(idStr);
        const prisma = getPrisma();

        // 1. Verify ownership
        // Find item and check if it belongs to an Oficio owned by the user
        const item = await prisma.catalogItem.findUnique({
            where: { id },
            select: {
                id: true,
                oficio: {
                    select: { owner: { select: { email: true } } }
                }
            }
        });

        if (!item) {
            return NextResponse.json({ error: "Item no encontrado" }, { status: 404 });
        }

        if (item.oficio.owner.email !== session.user.email) {
            return NextResponse.json({ error: "No tienes permiso para eliminar este item" }, { status: 403 });
        }

        // 2. Delete
        await prisma.catalogItem.delete({
            where: { id }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting item:", error);
        return NextResponse.json({ error: "Error interno" }, { status: 500 });
    }
}

export async function PUT(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: "No autorizado" }, { status: 401 });
        }

        const { id: idStr } = await params;
        const id = parseInt(idStr);
        const body = await req.json();
        const { name, description, price, imageUrl, images, condition, status } = body;

        const prisma = getPrisma();

        // 1. Verify ownership
        const item = await prisma.catalogItem.findUnique({
            where: { id },
            select: {
                id: true,
                imageUrl: true,
                images: true,
                oficio: {
                    select: { owner: { select: { email: true } } }
                }
            }
        });

        if (!item) {
            return NextResponse.json({ error: "Item no encontrado" }, { status: 404 });
        }

        if (item.oficio.owner.email !== session.user.email) {
            return NextResponse.json({ error: "No tienes permiso para editar este item" }, { status: 403 });
        }

        // 2. Update
        const updatedItem = await prisma.catalogItem.update({
            where: { id },
            data: {
                name,
                description,
                // @ts-ignore
                price: price ? parseFloat(price) : null,
                imageUrl: (images && images.length > 0) ? images[0] : (imageUrl || item.imageUrl),
                images: images || item.images,
                condition,
                status
            }
        });

        return NextResponse.json(updatedItem);

    } catch (error) {
        console.error("Error updating item:", error);
        return NextResponse.json({ error: "Error interno" }, { status: 500 });
    }
}
