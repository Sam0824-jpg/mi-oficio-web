import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { stripe } from "@/lib/stripe";

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "No autorizado." },
        { status: 401 }
      );
    }

    // 3. Buscar usuario y datos relacionados
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        subscriptions: true, // Include subscriptions
        // Incluir oficio si existe (relación inversa)
        // Nota: En el schema, la relación en User es 'oficios Oficio[]'
        // Pero si es OWNER, debería tener uno.
        oficios: {
          include: {
            categories: true,
            fotos: true,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            _count: {
                select: { followers: true }
            } as any,
            reviews: {
              include: {
                author: {
                  select: {
                    name: true
                  }
                }
              },
              orderBy: {
                createdAt: 'desc'
              }
            },
            catalog: true
          }
        }
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }

    // Estructurar la respuesta
    // Devolvemos todos los oficios
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const oficios = user.oficios;
    const oficio = oficios.length > 0 ? oficios[0] : null; // Keep for backward compat if needed temporarily

    // Calculate usage stats 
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
            oficio: { ownerId: user.id },
            creadoEn: { gte: startOfWeek }
        }
    });

    const recentPostsCount = await prisma.post.count({
        where: {
            authorId: user.id,
            createdAt: { gte: startOfWeek }
        }
    });
    
    // Count Mercadito Items (Batches + Singles)
    const recentMercaditoItems = user.oficios.length > 0 ? await prisma.catalogItem.findMany({
        where: {
            oficioId: user.oficios[0].id,

            isProduct: true,
            createdAt: { gte: startOfWeek }
        },
        select: { batchId: true, id: true }
    }) : [];
    
    const uniqueBatches = new Set(recentMercaditoItems.filter(i => i.batchId).map(i => i.batchId));
    const singles = recentMercaditoItems.filter(i => !i.batchId).length;
    const mercaditoCount = uniqueBatches.size + singles;

    // ── GRACE PERIOD ENFORCEMENT ────────────────────────────────────────
    // Si el graceDeadline ya pasó y la suscripción sigue como canceled con
    // un plan de pago, degradar automáticamente a FREE aquí mismo.
    const subToCheck = (user.subscriptions as any[]).find((s: any) =>
        s.graceDeadline &&
        new Date(s.graceDeadline) < now &&
        s.status === 'canceled' &&
        !s.planType.includes('FREE')
    );

    if (subToCheck) {
        const freePlan = subToCheck.planType.startsWith('MERCADITO')
            ? 'MERCADITO_FREE'
            : 'PROFESSIONAL_FREE';
        console.log(`[ME] Grace period expired for userId ${user.id}. Downgrading to ${freePlan}.`);

        await (prisma.subscription as any).update({
            where: { id: subToCheck.id },
            data: {
                planType: freePlan,
                graceDeadline: null,
                graceNotified: false,
                cancelAtPeriodEnd: false,
                currentPeriodEnd: null,
            }
        });

        // Retirar perks del oficio
        await prisma.oficio.updateMany({
            where: { ownerId: user.id },
            data: { verified: false, priority: 0 } as any
        });

        // Notificación de degradación
        const alreadyNotified = await prisma.notification.findFirst({
            where: { userId: user.id, type: 'SUBSCRIPTION_DOWNGRADED' },
            orderBy: { createdAt: 'desc' }
        });
        if (!alreadyNotified || (now.getTime() - new Date(alreadyNotified.createdAt).getTime()) > 24 * 60 * 60 * 1000) {
            await prisma.notification.create({
                data: {
                    userId: user.id,
                    title: '📋 Tu plan ha pasado al nivel gratuito',
                    message: 'El periodo de gracia ha terminado. Tu cuenta ahora está en el plan gratuito. Tus datos se conservan de forma segura. Puedes volver a suscribirte en cualquier momento.',
                    type: 'SUBSCRIPTION_DOWNGRADED',
                    link: '/suscripcion',
                    read: false,
                }
            });
        }

        // Re-fetch para devolver datos actualizados
        const refreshed = await prisma.user.findUnique({
            where: { id: user.id },
            select: { subscriptions: true }
        });
        if (refreshed) {
            (user as any).subscriptions = refreshed.subscriptions;
        }
    }
    // ── FIN GRACE PERIOD ENFORCEMENT ────────────────────────────────────

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        subscriptions: user.subscriptions
      },
      usage: {
        jobsLastWeek: recentJobsCount,
        postsLastWeek: recentPostsCount,
        mercaditoItemsLastWeek: mercaditoCount
      },
      oficio: oficio,
      oficios: oficios
    });

  } catch (error) {
    console.error("Error GET /api/users/me:", error);
    return NextResponse.json(
      { error: `Error interno: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const body = await req.json();
    const { descripcion, reviewsVisible, categorySlugs, showContact, showLocation, showSchedule, showSocial, showGallery } = body;

    if (descripcion === undefined && reviewsVisible === undefined && categorySlugs === undefined && showContact === undefined && showLocation === undefined && showSchedule === undefined && showSocial === undefined && showGallery === undefined) {
      return NextResponse.json({ error: "Datos requeridos" }, { status: 400 });
    }

    const prisma = getPrisma();
    
    // Get user ID from DB to be safe
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    
    const userId = user.id;


    // 2. Buscar el oficio del usuario
    const userOficio = await prisma.oficio.findFirst({
      where: { ownerId: userId }
    });

    if (!userOficio) {
      return NextResponse.json({ error: "Oficio no encontrado" }, { status: 404 });
    }

    // 3. Actualizar datos
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dataToUpdate: any = {};
    if (descripcion !== undefined) dataToUpdate.descripcion = descripcion;
    if (reviewsVisible !== undefined) dataToUpdate.reviewsVisible = reviewsVisible;
    if (showContact !== undefined) dataToUpdate.showContact = showContact;
    if (showLocation !== undefined) dataToUpdate.showLocation = showLocation;
    if (showSchedule !== undefined) dataToUpdate.showSchedule = showSchedule;
    if (showSocial !== undefined) dataToUpdate.showSocial = showSocial;
    if (showGallery !== undefined) dataToUpdate.showGallery = showGallery;
    if (body.paymentMethods !== undefined) dataToUpdate.paymentMethods = body.paymentMethods;

    if (categorySlugs !== undefined) {
        dataToUpdate.categories = {
            set: categorySlugs.map((slug: string) => ({ slug }))
        };
    }

    const updatedOficio = await prisma.oficio.update({
      where: { id: userOficio.id },
      data: dataToUpdate
    });

    return NextResponse.json(updatedOficio);

  } catch (error) {
    console.error("Error PUT /api/users/me:", error);
    return NextResponse.json(
      { error: "Error al actualizar perfil" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const prisma = getPrisma();
    
    // Get user ID
    const user = await prisma.user.findUnique({ 
        where: { email: session.user.email },
        include: { oficios: true }
    });
    
    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

    // 0. Cancel Stripe Subscriptions (CRITICAL)
    const activeSubscriptions = await prisma.subscription.findMany({
        where: { userId: user.id, status: { in: ['active', 'trialing'] } }
    });
    
    // Perform Stripe operations OUTSIDE the transaction because they are external side effects
    for (const sub of activeSubscriptions) {
        if (sub.stripeCustomerId) {
             try {
                 const stripesubs = await stripe.subscriptions.list({ customer: sub.stripeCustomerId, status: 'all' });
                 for (const ss of stripesubs.data) {
                     if (ss.status === 'active' || ss.status === 'trialing') {
                         await stripe.subscriptions.cancel(ss.id);
                     }
                 }
             } catch (e) {
                 console.error("Failed to cancel stripe subscription for user", user.id, e);
             }
        }
    }

    // 1. Database Cascade Delete (Atomic Transaction)
    await prisma.$transaction(async (tx) => {
        // 1. Delete Messages sent by user
        await tx.message.deleteMany({ where: { senderId: user.id } });

        // 2. Delete Conversations (User involved)
        const conversations = await tx.conversation.findMany({
            where: { OR: [{ participant1Id: user.id }, { participant2Id: user.id }] },
            select: { id: true }
        });
        const conversationIds = conversations.map((c) => c.id);
        if (conversationIds.length > 0) {
            await tx.message.deleteMany({ where: { conversationId: { in: conversationIds } } });
            await tx.conversation.deleteMany({ where: { id: { in: conversationIds } } });
        }

        // 3. Delete Service Requests (Sent by user)
        await tx.serviceRequest.deleteMany({ where: { clientId: user.id } });

        // 4. Delete Reviews given
        await tx.review.deleteMany({ where: { authorId: user.id } });

        // 5. Delete Job Applications (Sent by user)
        await tx.jobApplication.deleteMany({ where: { applicantId: user.id } });

        // 6. Delete Job Alerts
        await tx.jobAlert.deleteMany({ where: { userId: user.id } });

        // 7. Delete Posts and related SavedPosts (Incoming)
        const userPosts = await tx.post.findMany({ where: { authorId: user.id }, select: { id: true } });
        const userPostIds = userPosts.map(p => p.id);
        if (userPostIds.length > 0) {
            await tx.savedPost.deleteMany({ where: { postId: { in: userPostIds } } }); 
            await tx.post.deleteMany({ where: { authorId: user.id } });
        }

        // 8. Delete Subscriptions (DB records)
        await tx.subscription.deleteMany({ where: { userId: user.id } });
        
        // 8.5 Delete Follows 
        // @ts-ignore
        await tx.follow.deleteMany({ where: { userId: user.id } });
        
        // 8.6 Delete Notifications
        await tx.notification.deleteMany({ where: { userId: user.id } });

        // 8.7 Delete Saved Content (Outgoing)
        await tx.savedPost.deleteMany({ where: { userId: user.id } });
        await tx.savedCatalogItem.deleteMany({ where: { userId: user.id } });
        await tx.savedVacante.deleteMany({ where: { userId: user.id } });

        // 8.8 Delete Scheduled Reposts
        await tx.scheduledRepost.deleteMany({ where: { userId: user.id } });

        // 8.9 Delete DemandResponses for each oficio (the business responded to clients)
        for (const oficio of user.oficios) {
            await tx.demandResponse.deleteMany({ where: { oficioId: oficio.id } });
        }

        // 8.10 Delete DemandRequests made by the user as a client (and their responses)
        const clientDemands = await tx.demandRequest.findMany({
            where: { clientId: user.id },
            select: { id: true }
        });
        const clientDemandIds = clientDemands.map(d => d.id);
        if (clientDemandIds.length > 0) {
            await tx.demandResponse.deleteMany({ where: { requestId: { in: clientDemandIds } } });
            await tx.demandRequest.deleteMany({ where: { id: { in: clientDemandIds } } });
        }

        // 9. Delete Oficios and related data
        for (const oficio of user.oficios) {
            // Find Vacancies to clear incoming relations
            const vacantes = await tx.vacante.findMany({ where: { oficioId: oficio.id }, select: { id: true } });
            const vacanteIds = vacantes.map(v => v.id);
            
            if (vacanteIds.length > 0) {
                await tx.jobApplication.deleteMany({ where: { vacanteId: { in: vacanteIds } } });
                await tx.savedVacante.deleteMany({ where: { vacanteId: { in: vacanteIds } } });
                await tx.vacante.deleteMany({ where: { oficioId: oficio.id } });
            }
            
            await tx.foto.deleteMany({ where: { oficioId: oficio.id } });
            // SavedCatalogItem cascades automatically if configured, otherwise manual:
            const items = await tx.catalogItem.findMany({ where: { oficioId: oficio.id }, select: { id: true } });
            const itemIds = items.map(i => i.id);
            if (itemIds.length > 0) {
                 await tx.savedCatalogItem.deleteMany({ where: { catalogItemId: { in: itemIds } } });
                 // NEW: Delete ScheduledReposts referencing these items (incoming from other users)
                 await tx.scheduledRepost.deleteMany({ where: { sourceItemId: { in: itemIds } } });
                 await tx.catalogItem.deleteMany({ where: { oficioId: oficio.id } });
            }

            await tx.serviceRequest.deleteMany({ where: { oficioId: oficio.id } }); 
            await tx.review.deleteMany({ where: { oficioId: oficio.id } }); 
            // @ts-ignore
            await tx.follow.deleteMany({ where: { oficioId: oficio.id } }); 
            
            await tx.oficio.delete({ where: { id: oficio.id } });
        }

        // 10. Delete Account (OAuth)
        await tx.account.deleteMany({ where: { userId: user.id } });

        // 11. Finally, Delete User
        await tx.user.delete({
            where: { id: user.id }
        });
    }, {
        maxWait: 5000, // default: 2000
        timeout: 10000 // default: 5000
    });

    return NextResponse.json({ message: "Cuenta eliminada exitosamente" });

  } catch (error) {
    console.error("Error DELETE /api/users/me:", error);
    // Return detailed error for debugging, but in production maybe generic
    return NextResponse.json(
      { error: `Error al eliminar cuenta: ${(error as Error).message}` },
      { status: 500 }
    );
  }
}

