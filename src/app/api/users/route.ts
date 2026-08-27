import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import bcrypt from "bcryptjs"; 
import { UserRole } from "@prisma/client";
import { resolveInitialPlan } from "@/lib/plans";

// Reverse geocode coordinates → localidad, estado via Nominatim
async function reverseGeocode(lat: number, lng: number): Promise<{ localidad: string; estado: string; pais: string } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=es`;
    const res = await fetch(url, { headers: { 'User-Agent': 'mi-oficio-web/1.0' } });
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data.address || {};
    const localidad = addr.city || addr.town || addr.municipality || addr.village || addr.county || null;
    const estado = addr.state || null;
    if (!localidad && !estado) return null;
    return { localidad: localidad || '', estado: estado || '', pais: addr.country || 'México' };
  } catch {
    return null;
  }
}

const SALT_ROUNDS = 10; 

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

    // 4b. Geocodificación ANTES de abrir la transacción: es una llamada HTTP a un
    // servicio externo y mantenerla dentro bloqueaba una conexión de la base de
    // datos durante segundos, con riesgo de agotar el pool o de timeout.
    const lat = oficioData?.lat ? parseFloat(oficioData.lat) : null;
    const lng = oficioData?.lng ? parseFloat(oficioData.lng) : null;

    let geoLocalidad: string | null = null;
    let geoEstado: string | null = null;
    let geoPais: string | null = null;

    if (role === UserRole.OWNER && lat && lng) {
      const geo = await reverseGeocode(lat, lng);
      if (geo) {
        geoLocalidad = geo.localidad;
        geoEstado = geo.estado;
        geoPais = geo.pais;
      }
    }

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

      // Suscripción inicial idéntica a la de los registros por Google/Facebook:
      // siempre un plan gratuito 'active'. Un plan de pago pedido en el body se
      // ignora; se concede solo desde el webhook de Stripe tras confirmar el cobro.
      await tx.subscription.create({
          data: {
              userId: newUser.id,
              planType: resolveInitialPlan(body.planType),
              status: 'active'
          }
      });

      // Si es OWNER, crear Oficio
      if (role === UserRole.OWNER && oficioData) {
        await tx.oficio.create({
          data: {
            titulo: oficioData.titulo,
            descripcion: oficioData.descripcion || `Servicios de ${oficioData.titulo}`,
            telefono: oficioData.telefono,
            direccionText: oficioData.direccionText,
            googleMapsUrl: oficioData.googleMapsUrl,
            facebook: oficioData.facebook,
            instagram: oficioData.instagram,
            whatsapp: oficioData.whatsapp,
            logo: oficioData.logo,
            latitud: lat,
            longitud: lng,
            localidad: geoLocalidad,
            estado: geoEstado,
            pais: geoPais,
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
      { error: "No se pudo completar el registro. Intenta de nuevo." },
      { status: 500 }
    );
  }
}