import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { requireVerifiedUser } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { patchPostBody } from "@/lib/schemas";

export async function DELETE(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  try {
    const authz = await requireVerifiedUser();
    if (!authz.ok) return authz.response;

    const prisma = getPrisma();
    const postId = parseInt(params.id, 10);

    if (!Number.isFinite(postId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true },
    });

    if (!post) {
      return NextResponse.json({ error: "Publicación no encontrada" }, { status: 404 });
    }

    if (authz.userId !== post.authorId) {
        return NextResponse.json({ error: "No tienes permiso para eliminar esta publicación" }, { status: 403 });
    }

    await prisma.post.delete({
      where: { id: postId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting post:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  try {
    const authz = await requireVerifiedUser();
    if (!authz.ok) return authz.response;

    const parsed = parseBody(patchPostBody, await req.json());
    if (!parsed.ok) return parsed.response;

    const prisma = getPrisma();
    const postId = parseInt(params.id, 10);

    if (!Number.isFinite(postId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true },
    });

    if (!post) {
      return NextResponse.json({ error: "Publicación no encontrada" }, { status: 404 });
    }

    if (authz.userId !== post.authorId) {
        return NextResponse.json({ error: "No tienes permiso para editar esta publicación" }, { status: 403 });
    }

    await prisma.post.update({
      where: { id: postId },
      data: { content: parsed.data.content },
      select: { id: true },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating post:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
