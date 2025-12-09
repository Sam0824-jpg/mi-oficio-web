import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

const JWT_SECRET = process.env.JWT_SECRET || "SECRETO_DE_FALLBACK";

export async function GET() {
  try {
    const prisma = getPrisma();
    const vacantes = await prisma.vacante.findMany({
      where: { isActive: true },
      include: {
        oficio: {
          select: {
            titulo: true,
            direccionText: true
          }
        }
      },
      orderBy: {
        creadoEn: 'desc'
      }
    });

    return NextResponse.json(vacantes);
  } catch (error) {
    console.error("Error fetching vacantes:", error);
    return NextResponse.json({ error: "Error al obtener vacantes" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    
    if (!session?.user?.email) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    
    if (!user) {
         return NextResponse.json({ error: "Usuario no encontrado" }, { status: 401 });
    }
    
    const userId = user.id;

    const body = await req.json();
    const { 
        titulo, 
        descripcion, 
        tipoHorario, 
        rangoHoras, 
        diasLaborales, 
        sueldo 
    } = body;

    if (!titulo || !descripcion || !tipoHorario || !diasLaborales) {
      return NextResponse.json({ error: "Faltan campos obligatorios" }, { status: 400 });
    }

    // prisma is already defined above
    
    // Verificar que el usuario sea OWNER y tenga un oficio
    const userOficio = await prisma.oficio.findFirst({
        where: { ownerId: userId }
    });

    if (!userOficio) {
        return NextResponse.json({ error: "Debes tener un oficio registrado para publicar empleos." }, { status: 403 });
    }

    const vacante = await prisma.vacante.create({
      data: {
        titulo,
        descripcion,
        tipoHorario,
        rangoHoras,
        diasLaborales: JSON.stringify(diasLaborales), // Aseguramos que se guarde como string
        sueldo,
        oficioId: userOficio.id
      }
    });

    return NextResponse.json(vacante, { status: 201 });
  } catch (error) {
    console.error("Error creating vacante:", error);
    return NextResponse.json({ error: "Error al crear la vacante" }, { status: 500 });
  }
}
