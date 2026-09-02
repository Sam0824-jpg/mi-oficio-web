import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { requireUserId } from "@/lib/auth";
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
    const role = searchParams.get('role'); // 'owner' to see even non-active ones?
    const limit = clampLimit(searchParams.get("limit"), 20, 50);

    const where: any = {};
    
    // If filtering by oficioId (e.g. Owner looking at their own jobs)
    if (oficioId) {
        where.oficioId = parseInt(oficioId);
        // If owner, maybe show all? For now let's keep isActive logic simple or open.
        // Usually, an owner wants to see ALL their jobs, active or not.
        // But the previous code hardcoded `where: { isActive: true }`.
        // Let's allow overriding isActive if it's the specific oficio view (implied by oficioId present?)
        // Or keep showing only active ones on public feed.
    } else {
        where.isActive = true;
    }

    const session = await auth();
    const sessionUserId = parseInt(String((session?.user as { id?: string })?.id || ""), 10);
    const userId = Number.isFinite(sessionUserId) ? sessionUserId : undefined;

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
    const authz = await requireUserId();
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
        applicationConfig
    } = parsed.data;

    // prisma is already defined above
    
    // Verificar que el usuario sea OWNER y tenga un oficio
    const userOficio = await prisma.oficio.findFirst({
        where: { ownerId: userId },
        select: { id: true, titulo: true },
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
