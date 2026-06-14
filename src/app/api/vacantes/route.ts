import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { sendNewJobEmail } from "@/lib/email";

const JWT_SECRET = process.env.JWT_SECRET || "SECRETO_DE_FALLBACK";

export async function GET(req: Request) {
  try {
    const prisma = getPrisma();
    const { searchParams } = new URL(req.url);
    const oficioId = searchParams.get('oficioId');
    const role = searchParams.get('role'); // 'owner' to see even non-active ones?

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

    let userId: number | undefined;
    const session = await auth();
    
    if (session?.user?.email) {
        const user = await prisma.user.findUnique({ where: { email: session.user.email }, select: { id: true } });
        userId = user?.id;
    }

    const vacantes = await prisma.vacante.findMany({
      where,
      include: {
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
    const user = await prisma.user.findUnique({ 
        where: { email: session.user.email },
        include: { subscriptions: true } // Include subscriptions
    });
    
    if (!user) {
         return NextResponse.json({ error: "Usuario no encontrado" }, { status: 401 });
    }
    
    const userId = user.id;

    // --- SUBSCRIPTION CHECK ---
    const { getUserActivePlan, getSubscriptionFeatures } = await import("@/lib/permissions"); // Dynamic import to avoid circular dep if any (though unlikely here)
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
        // Calendar Week Reset (Monday, Mexico City Time UTC-6)
        const now = new Date();
        const MEXICO_OFFSET = 6 * 60 * 60 * 1000; // 6 hours
        const nowMexico = new Date(now.getTime() - MEXICO_OFFSET);
        
        const day = nowMexico.getUTCDay(); // 0 (Sun) - 6 (Sat)
        const diff = day === 0 ? 6 : day - 1; 

        // Start of Week in Mexico Time (Epoch)
        const startOfWeekMexico = new Date(nowMexico);
        startOfWeekMexico.setUTCDate(nowMexico.getUTCDate() - diff);
        startOfWeekMexico.setUTCHours(0, 0, 0, 0);

        // Convert back to UTC for DB Query
        const startOfWeek = new Date(startOfWeekMexico.getTime() + MEXICO_OFFSET);
        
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

    const body = await req.json();
    const { 
        titulo, 
        descripcion, 
        tipoHorario, 
        rangoHoras, 
        diasLaborales, 
        sueldo,
        applicationConfig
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
        applicationConfig: applicationConfig ? JSON.stringify(applicationConfig) : null,
        oficioId: userOficio.id
      } as any
    });

    // Notify Followers
    (async () => {
        try {
            const followers = await prisma.follow.findMany({
                where: { 
                    oficioId: userOficio.id,
                    notifyJobs: true
                },
                include: {
                    user: { select: { email: true } }
                }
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
