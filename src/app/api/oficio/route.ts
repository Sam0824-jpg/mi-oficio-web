import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { UserRole } from "@/generated/prisma"; 
// Asume que la función de verificación de token (middleware) ya ha autenticado y proporcionado el userId
// En una app real, obtendrías el userId del token JWT.

// POST: Crear o actualizar el perfil de un oficio
export async function POST(req: Request) {
    const prisma = getPrisma();
    try {
        const body = await req.json();
        // Incluimos las listas para el catálogo y fotos, con valores por defecto
        const { 
            userId, titulo, descripcion, telefono, direccionText, latitud, longitud, 
            facebook, instagram, catalogItems = [], fotos = [] 
        } = body;

        if (!userId || !titulo || !descripcion) {
            return NextResponse.json({ error: "Faltan campos esenciales del negocio." }, { status: 400 });
        }

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user || user.role !== UserRole.OWNER) {
            return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
        }

        // Usamos upsert para crear o actualizar el oficio en una sola operación atómica.
// src/app/api/oficio/route.ts

// ... (inicio del archivo, después de la verificación del usuario)

// 2. Crear o actualizar el perfil principal (Oficio)
        // 2. Crear o actualizar el perfil principal (Oficio)
        // Como ownerId no es único, buscamos el primero (o deberíamos recibir un ID si hay múltiples)
        const existingOficio = await prisma.oficio.findFirst({
            where: { ownerId: userId }
        });

        let updatedOficio;

        if (existingOficio) {
            updatedOficio = await prisma.oficio.update({
                where: { id: existingOficio.id },
                data: {
                    titulo, descripcion, telefono, direccionText, latitud, longitud, facebook, instagram,
                    catalog: { create: catalogItems },
                    fotos: { create: fotos },
                },
                include: { catalog: true, fotos: true }
            });
        } else {
            updatedOficio = await prisma.oficio.create({
                data: {
                    titulo, descripcion, telefono, direccionText, latitud, longitud, facebook, instagram,
                    owner: { connect: { id: userId } },
                    catalog: { create: catalogItems },
                    fotos: { create: fotos },
                },
                include: { catalog: true, fotos: true }
            });
        }


        return NextResponse.json({ 
            message: "Perfil de oficio, catálogo y galería guardados exitosamente.", 
            oficio: updatedOficio 
        });

    } catch (error) {
        console.error("Error al guardar el perfil de oficio:", error);
        return NextResponse.json({ error: "Error interno al procesar el perfil." }, { status: 500 });
    }
}
