import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { requireVerifiedUser, resolveOwnedOficio } from "@/lib/auth";
import { sendNewJobEmail } from "@/lib/email";
import { getUserActivePlan, getSubscriptionFeatures } from "@/lib/permissions";
import { startOfMexicoWeek } from "@/lib/week";
import { parseBody } from "@/lib/parse-body";
import { createVacanteBody } from "@/lib/schemas";
import { clampLimit, olderThanCursor, takePage } from "@/lib/cursor";



export async function GET(req: Request) {
  try {
    const prisma = getPrisma();
    const { searchParams } = new URL(req.url);
    const oficioId = searchParams.get('oficioId');
    const limit = clampLimit(searchParams.get("limit"), 20, 50);

    const where: { oficioId?: number; isActive?: boolean } = {};

    const session = await auth();
    const sessionUserId = parseInt(String((session?.user as { id?: string })?.id || ""), 10);
    const userId = Number.isFinite(sessionUserId) ? sessionUserId : undefined;

    if (oficioId) {
        const parsedOficioId = parseInt(oficioId, 10);
        if (!Number.isFinite(parsedOficioId)) {
            return NextResponse.json({ error: "oficioId inválido." }, { status: 400 });
        }
        where.oficioId = parsedOficioId;
        // Las inactivas solo las ve el dueño. Antes, pasar oficioId bastaba
        // para listar borradores de cualquiera.
        if (userId) {
            const owned = await prisma.oficio.findFirst({
                where: { id: parsedOficioId, ownerId: userId },
                select: { id: true },
            });
            if (!owned) where.isActive = true;
        } else {
            where.isActive = true;
        }
    } else {
        where.isActive = true;
    }

    const vacantes = await prisma.vacante.findMany({
      where: { AND: [where, olderThanCursor(searchParams.get("cursor"), "creadoEn")] },
      select: {
        id: true,
        titulo: true,
        descripcion: true,
        tipoHorario: true,
        rangoHoras: true,
        diasLaborales: true,
        sueldo: true,
        creadoEn: true,
        isActive: true,
        applicationConfig: true,
        oficio: {
         select: {
             id: true,
             titulo: true,
             localidad: true,
             estado: true,
             logo: true,
             ownerId: true
           }
        },
        _count: {
            select: { applications: true }
        },
        applications: userId ? {
            where: { applicantId: userId },
            select: { status: true }
        } : undefined,
        savedBy: userId ? {
            where: { userId: userId },
            select: { id: true }
        } : undefined
      },
      orderBy: [{ creadoEn: "desc" }, { id: "desc" }],
      take: limit + 1,
    });

    return NextResponse.json(
      takePage(vacantes, limit, (v) => ({ id: v.id, at: v.creadoEn }))
    );
  } catch (error) {
    console.error("Error fetching vacantes:", error);
    return NextResponse.json({ error: "Error al obtener vacantes" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const authz = await requireVerifiedUser();
    if (!authz.ok) return authz.response;
    const userId = authz.userId;

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            subscriptions: {
                select: { planType: true, status: true, currentPeriodEnd: true },
            },
        },
    });

    if (!user) {
         return NextResponse.json({ error: "Usuario no encontrado" }, { status: 401 });
    }

    // --- SUBSCRIPTION CHECK ---
    const plan = getUserActivePlan(user);
    const features = getSubscriptionFeatures(plan);

    // Casting to any to handle union type property access error during build
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const safeFeatures = features as any;
    
    if (!safeFeatures.canPostJobs) {
        return NextResponse.json({ 
            error: "Tu plan actual no permite publicar empleos. Actualiza tu suscripción." 
        }, { status: 403 });
    }

    // Check Weekly Limit
    if (safeFeatures.maxJobsPerWeek < 999) { // 999 = unlimited
        const startOfWeek = startOfMexicoWeek();
        
        const recentJobsCount = await prisma.vacante.count({
            where: {
                oficio: { ownerId: userId },
                creadoEn: { gte: startOfWeek }
            }
        });

        if (recentJobsCount >= safeFeatures.maxJobsPerWeek) {
             return NextResponse.json({ 
                error: `Has alcanzado el límite de ${safeFeatures.maxJobsPerWeek} empleos por semana de tu plan.` 
            }, { status: 403 });
        }
    }
    // ---------------------------

    const parsed = parseBody(createVacanteBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { 
        titulo, 
        descripcion, 
        tipoHorario, 
        rangoHoras, 
        diasLaborales, 
        sueldo,
        applicationConfig,
        oficioId: requestedOficioId,
    } = parsed.data;

    // prisma is already defined above
    
    const owned = await resolveOwnedOficio(userId, requestedOficioId);
    if (!owned.ok) return owned.response;
    const userOficio = owned.oficio;

    const vacante = await prisma.vacante.create({
      data: {
        titulo,
        descripcion,
        tipoHorario,
        rangoHoras,
        diasLaborales: JSON.stringify(diasLaborales), // Aseguramos que se guarde como string
        sueldo,
        applicationConfig: applicationConfig ? JSON.stringify(applicationConfig) : null,
        oficioId: userOficio.id
      } as any,
      select: { id: true },
    });

    // Notify Followers
    (async () => {
        try {
            const followers = await prisma.follow.findMany({
                where: {
                    oficioId: userOficio.id,
                    notifyJobs: true,
                },
                select: {
                    user: { select: { email: true } },
                },
                take: 200,
                orderBy: { id: "desc" },
            });

            const emailPromises = followers
                .filter(f => f.user.email)
                .map(f => sendNewJobEmail(f.user.email, userOficio.titulo, titulo, vacante.id));
            
            await Promise.allSettled(emailPromises);
        } catch (err) {
            console.error("Error sending job notifications:", err);
        }
    })();

    return NextResponse.json(vacante, { status: 201 });
  } catch (error) {
    console.error("Error creating vacante:", error);
    return NextResponse.json({ error: "Error al crear la vacante" }, { status: 500 });
  }
}
