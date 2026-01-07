import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import bcrypt from "bcryptjs"; 
// ✅ CORREGIDO: Importa UserRole desde la ruta generada
import { UserRole } from "@prisma/client"; 
import { geocodeAddress } from "@/lib/geocoding"; 

const SALT_ROUNDS = 10; 

// GET: Obtener todos los usuarios
export async function GET() {
  try {
    const prisma = getPrisma();
    
    const users = await prisma.user.findMany({
        select: { 
            id: true, 
            email: true, 
            role: true, 
            name: true,  // ✅ Aseguramos que 'name' esté aquí
            createdAt: true // ✅ 'createdAt' sí existe en el modelo, y debe ser true si se quiere devolver.
        } 
    });
    return NextResponse.json(users);
  } catch (error) {
    console.error("Error GET /users:", error);
    return NextResponse.json(
      { error: "Error al obtener usuarios" },
      { status: 500 }
    );
  }
}

// POST: Crear un nuevo usuario (Registro)
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const prisma = getPrisma();
    
    // Incluimos 'name' y 'oficioData' en la desestructuración
    const { email, password, role, name, oficioData } = body; 

    // 1. Validación de campos obligatorios
    if (!email || !password || !role || !name) { 
      return NextResponse.json(
        { error: "Faltan campos obligatorios: name, email, password o role." },
        { status: 400 }
      );
    }
    
    // 2. Validación de rol
    if (role !== UserRole.OWNER && role !== UserRole.USER) {
        return NextResponse.json(
            { error: "El rol proporcionado no es válido. Debe ser USER u OWNER." },
            { status: 400 }
        );
    }

    // Validación de datos de oficio si es OWNER
    if (role === UserRole.OWNER) {
      if (!oficioData || (!oficioData.categorySlug && (!oficioData.categorySlugs || oficioData.categorySlugs.length === 0)) || !oficioData.titulo || !oficioData.telefono) {
        return NextResponse.json(
          { error: "Faltan datos del oficio (categoría, título o teléfono)." },
          { status: 400 }
        );
      }
    }

    // 3. Verificar si el usuario ya existe
    const existingUser = await prisma.user.findUnique({
        where: { email },
    });

    if (existingUser) {
        return NextResponse.json(
            { error: "El email ya está registrado." },
            { status: 409 } 
        );
    }

    // 4. Hashing de la contraseña
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // 5. Creación del nuevo usuario (y oficio si aplica) en una transacción
    const result = await prisma.$transaction(async (tx) => {
      // Crear Usuario
      const newUser = await tx.user.create({
        data: {
          email: email,
          password: hashedPassword, 
          role: role,              
          name: name,
        },
        select: { 
          id: true,
          email: true,
          role: true,
          name: true,
          createdAt: true,
        }
      });

      // Crear Suscripción Inicial
      // Si recibimos un planType en el body, lo usamos. Si no, asignamos el FREE correspondiente al rol.
      let initialPlan = body.planType;

      if (!initialPlan) {
          if (role === UserRole.OWNER) {
              initialPlan = "PROFESSIONAL_FREE";
          } else if (role === "MERCADITO" || (role === UserRole.OWNER && oficioData?.isMercadito)) { // Fallback check
              initialPlan = "MERCADITO_FREE";
          } else {
              initialPlan = "PROFESSIONAL_FREE"; // Default generic
          }
      }

      // Validar que el plan sea válido (Basic Enum check via string)
      // En un entorno estricto importaríamos el Enum SubscriptionPlan, pero aquí pasamos el string.
      // Prisma lanzará error si el string no coincide con el Enum en la DB.
      
      // Validar que el plan sea válido
      const isPaidPlan = initialPlan.includes('BASIC') || initialPlan.includes('PREMIUM');
      
      await tx.subscription.create({
          data: {
              userId: newUser.id,
              planType: initialPlan,
              status: isPaidPlan ? 'incomplete' : 'active'
          }
      });

      // Si es OWNER, crear Oficio
      if (role === UserRole.OWNER && oficioData) {
        let lat = oficioData.lat ? parseFloat(oficioData.lat) : null;
        let lng = oficioData.lng ? parseFloat(oficioData.lng) : null;

        // Si no hay coordenadas pero hay dirección, geocodificar (SOLO UNA VEZ)
        if ((!lat || !lng) && oficioData.direccionText) {
            console.log("Geocoding address:", oficioData.direccionText);
            const coords = await geocodeAddress(oficioData.direccionText);
            if (coords) {
                lat = coords.lat;
                lng = coords.lng;
                console.log("Geocoding success:", coords);
            }
        }

        await tx.oficio.create({
          data: {
            titulo: oficioData.titulo,
            descripcion: oficioData.descripcion || `Servicios de ${oficioData.titulo}`,
            telefono: oficioData.telefono,
            direccionText: oficioData.direccionText,
            googleMapsUrl: oficioData.googleMapsUrl, // NEW FIELD
            facebook: oficioData.facebook,
            instagram: oficioData.instagram,
            whatsapp: oficioData.whatsapp,
            logo: oficioData.logo,
            latitud: lat,
            longitud: lng,
            owner: {
              connect: { id: newUser.id }
            },
            categories: {
              connect: oficioData.categorySlugs 
                ? oficioData.categorySlugs.map((slug: string) => ({ slug }))
                : oficioData.categorySlug 
                    ? [{ slug: oficioData.categorySlug }] 
                    : []
            },
            schedule: oficioData.schedule ? JSON.stringify(oficioData.schedule) : null,
            servicioDomicilio: oficioData.servicioDomicilio || false,
            paymentMethods: oficioData.paymentMethods || []
          }
        });
      }

      return newUser;
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Error POST /users (registro):", error);
    return NextResponse.json(
      { error: `Error interno al crear usuario: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}