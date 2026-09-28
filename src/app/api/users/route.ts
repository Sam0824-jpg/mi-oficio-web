import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import { resolveInitialPlan } from "@/lib/plans";
import { reverseGeocode } from "@/lib/geocode";
import { parseBody } from "@/lib/parse-body";
import { registerBody } from "@/lib/schemas";
import { isCloudinaryUrl } from "@/lib/media";
import { checkRequestLimit, getClientIp } from "@/lib/rate-limit";
import { issueVerificationEmail } from "@/lib/email-verification";
import { hashPassword } from "@/lib/password"; 

// POST: Crear un nuevo usuario (Registro)
export async function POST(req: Request) {
  try {
    const limit = await checkRequestLimit(`register:${getClientIp(req)}`, 5, 60 * 60 * 1000);
    if (!limit.success) {
      return NextResponse.json(
        { error: "Demasiados registros desde esta red. Inténtalo más tarde." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds ?? 3600) } },
      );
    }

    const parsed = parseBody(registerBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { email, password, role, name, oficioData, planType } = parsed.data;

    if (role === UserRole.OWNER) {
      if (!oficioData || (!oficioData.categorySlug && (!oficioData.categorySlugs || oficioData.categorySlugs.length === 0))) {
        return NextResponse.json(
          { error: "Faltan datos del oficio (categoría, título o teléfono)." },
          { status: 400 }
        );
      }
      if (oficioData.logo && !isCloudinaryUrl(oficioData.logo)) {
        return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
      }
    }

    const prisma = getPrisma();
    const existingUser = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
    });

    if (existingUser) {
        return NextResponse.json(
            { error: "El email ya está registrado." },
            { status: 409 } 
        );
    }

    // 4. Hashing de la contraseña
    const hashedPassword = await hashPassword(password);

    // 4b. Geocodificación ANTES de abrir la transacción: es una llamada HTTP a un
    // servicio externo y mantenerla dentro bloqueaba una conexión de la base de
    // datos durante segundos, con riesgo de agotar el pool o de timeout.
    const lat = oficioData?.lat ?? null;
    const lng = oficioData?.lng ?? null;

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
      // El asistente de /register manda USER y elige el tipo después. OWNER
      // con oficio es el alta completa por API (no el flujo de Google).
      const finishedNow = role === UserRole.OWNER && !!oficioData;

      const newUser = await tx.user.create({
        data: {
          email: email,
          password: hashedPassword, 
          role: role,              
          name: name,
          onboardingComplete: finishedNow,
        },
        select: { 
          id: true,
          email: true,
          role: true,
          name: true,
          createdAt: true,
        }
      });

      // La suscripción se crea al cerrar el alta (cliente, plan gratis o pago).
      // Si el body trae un plan de pago se ignora: eso solo lo confirma Stripe.
      if (finishedNow) {
        await tx.subscription.create({
            data: {
                userId: newUser.id,
                planType: resolveInitialPlan(planType),
                status: 'active'
            }
        });
      }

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
            logo: oficioData.logo || null,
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
                ? oficioData.categorySlugs.map((slug) => ({ slug }))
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

    try {
      await issueVerificationEmail(result);
    } catch (error) {
      console.error("Error enviando correo de verificación:", error);
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Error POST /users (registro):", error);
    return NextResponse.json(
      { error: "No se pudo completar el registro. Intenta de nuevo." },
      { status: 500 }
    );
  }
}