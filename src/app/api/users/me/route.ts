import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { presentSubscriptionAfterGrace } from "@/lib/grace-period";
import { startOfMexicoWeek } from "@/lib/week";
import { requireOnboardedUser, requireUserId, resolveOwnedOficio } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { deleteMeBody, updateMeOficioBody } from "@/lib/schemas";
import { checkRequestLimit } from "@/lib/rate-limit";
import bcrypt from "bcryptjs";

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;

    // 3. Buscar usuario y datos relacionados
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: authz.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        onboardingComplete: true,
        emailVerified: true,
        createdAt: true,
        subscriptions: {
          select: {
            id: true,
            planType: true,
            status: true,
            currentPeriodEnd: true,
            cancelAtPeriodEnd: true,
            graceDeadline: true,
            graceNotified: true,
            trialUsed: true,
            createdAt: true,
          },
        },
        // Incluir oficio si existe (relación inversa)
        // Nota: En el schema, la relación en User es 'oficios Oficio[]'
        // Pero si es OWNER, debería tener uno.
        oficios: {
          select: {
            id: true,
            titulo: true,
            descripcion: true,
            logo: true,
            telefono: true,
            direccionText: true,
            googleMapsUrl: true,
            facebook: true,
            instagram: true,
            whatsapp: true,
            servicioDomicilio: true,
            latitud: true,
            longitud: true,
            localidad: true,
            estado: true,
            paymentMethods: true,
            factura: true,
            aceptaVales: true,
            reviewsVisible: true,
            showContact: true,
            showLocation: true,
            showSchedule: true,
            showSocial: true,
            showGallery: true,
            showCatalog: true,
            showOwnerName: true,
            verified: true,
            avgRating: true,
            schedule: true,
            categories: { select: { name: true, slug: true } },
            catalog: {
              where: { isProduct: false },
              select: { id: true, name: true, price: true, description: true, imageUrl: true },
              orderBy: { id: "asc" },
            },
            fotos: {
              select: { id: true, url: true, category: true },
              take: 40,
              orderBy: { id: "desc" },
            },
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            _count: {
                select: { followers: true, reviews: true }
            } as any,
            reviews: {
              select: {
                id: true,
                rating: true,
                ratingService: true,
                ratingPrice: true,
                ratingQuality: true,
                comentario: true,
                createdAt: true,
                author: { select: { name: true } },
              },
              orderBy: {
                createdAt: 'desc'
              },
              take: 20,
            },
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

    const now = new Date();
    const startOfWeek = startOfMexicoWeek(now);
    const oficioId = user.oficios[0]?.id;

    const [recentJobsCount, recentPostsCount, recentMercaditoItems] = await Promise.all([
        prisma.vacante.count({
            where: {
                oficio: { ownerId: user.id },
                creadoEn: { gte: startOfWeek },
            },
        }),
        prisma.post.count({
            where: {
                authorId: user.id,
                createdAt: { gte: startOfWeek },
            },
        }),
        oficioId
            ? prisma.catalogItem.findMany({
                where: {
                    oficioId,
                    isProduct: true,
                    createdAt: { gte: startOfWeek },
                },
                select: { batchId: true, id: true },
            })
            : Promise.resolve([]),
    ]);

    const uniqueBatches = new Set(recentMercaditoItems.filter(i => i.batchId).map(i => i.batchId));
    const singles = recentMercaditoItems.filter(i => !i.batchId).length;
    const mercaditoCount = uniqueBatches.size + singles;

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        onboardingComplete: user.onboardingComplete,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
        subscriptions: user.subscriptions.map((s) => presentSubscriptionAfterGrace(s, now)),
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
      { error: "Error interno." },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const authz = await requireOnboardedUser();
    if (!authz.ok) return authz.response;

    const parsed = parseBody(updateMeOficioBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { oficioId, descripcion, reviewsVisible, categorySlugs, showContact, showLocation, showSchedule, showSocial, showGallery, paymentMethods } = parsed.data;

    if (descripcion === undefined && reviewsVisible === undefined && categorySlugs === undefined && showContact === undefined && showLocation === undefined && showSchedule === undefined && showSocial === undefined && showGallery === undefined && paymentMethods === undefined) {
      return NextResponse.json({ error: "Datos requeridos" }, { status: 400 });
    }

    const prisma = getPrisma();
    const owned = await resolveOwnedOficio(authz.userId, oficioId);
    if (!owned.ok) return owned.response;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dataToUpdate: any = {};
    if (descripcion !== undefined) dataToUpdate.descripcion = descripcion;
    if (reviewsVisible !== undefined) dataToUpdate.reviewsVisible = reviewsVisible;
    if (showContact !== undefined) dataToUpdate.showContact = showContact;
    if (showLocation !== undefined) dataToUpdate.showLocation = showLocation;
    if (showSchedule !== undefined) dataToUpdate.showSchedule = showSchedule;
    if (showSocial !== undefined) dataToUpdate.showSocial = showSocial;
    if (showGallery !== undefined) dataToUpdate.showGallery = showGallery;
    if (paymentMethods !== undefined) dataToUpdate.paymentMethods = paymentMethods;

    if (categorySlugs !== undefined) {
        dataToUpdate.categories = {
            set: categorySlugs.map((slug) => ({ slug }))
        };
    }

    const updatedOficio = await prisma.oficio.update({
      where: { id: owned.oficio.id },
      data: dataToUpdate,
      select: {
        id: true,
        descripcion: true,
        reviewsVisible: true,
        showContact: true,
        showLocation: true,
        showSchedule: true,
        showSocial: true,
        showGallery: true,
        paymentMethods: true,
        categories: { select: { slug: true } },
      },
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
    const authz = await requireUserId();
    if (!authz.ok) return authz.response;

    const limit = await checkRequestLimit(`delete-account:${authz.userId}`, 5, 15 * 60 * 1000);
    if (!limit.success) {
      return NextResponse.json(
        { error: "Demasiados intentos. Inténtalo más tarde." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds ?? 900) } },
      );
    }

    const parsed = parseBody(deleteMeBody, await req.json().catch(() => ({})));
    if (!parsed.ok) return parsed.response;

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
        where: { id: authz.userId },
        select: {
            id: true,
            email: true,
            password: true,
            oficios: { select: { id: true } },
        },
    });
    
    if (!user) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

    // Sin esto, una sesión robada o el XSS de los enlaces del perfil bastaba
    // para cancelar Stripe y borrar el negocio entero.
    if (parsed.data.email.toLowerCase() !== user.email.toLowerCase()) {
      return NextResponse.json({ error: "El correo no coincide." }, { status: 400 });
    }
    if (user.password) {
      if (!parsed.data.password || !(await bcrypt.compare(parsed.data.password, user.password))) {
        return NextResponse.json({ error: "Contraseña incorrecta." }, { status: 403 });
      }
    }

    // 0. Cancel Stripe Subscriptions (CRITICAL)
    const billingSubscriptions = await prisma.subscription.findMany({
        where: { userId: user.id, stripeCustomerId: { not: null } },
        select: { stripeCustomerId: true },
    });
    
    // Perform Stripe operations OUTSIDE the transaction because they are external side effects
    const seenCustomers = new Set<string>();
    for (const sub of billingSubscriptions) {
        if (!sub.stripeCustomerId || seenCustomers.has(sub.stripeCustomerId)) continue;
        seenCustomers.add(sub.stripeCustomerId);
        try {
            const stripesubs = await stripe.subscriptions.list({ customer: sub.stripeCustomerId, status: 'all' });
            for (const ss of stripesubs.data) {
                if (ss.status !== 'canceled' && ss.status !== 'incomplete_expired') {
                    await stripe.subscriptions.cancel(ss.id);
                }
            }
        } catch (e) {
            console.error("Failed to cancel stripe subscription for user", user.id, e);
        }
    }

    // 1. Database Cascade Delete (Atomic Transaction)
    await prisma.$transaction(async (tx) => {
        // 1. Delete Messages sent by user
        await tx.message.deleteMany({ where: { senderId: user.id } });

        const conversationWhere = {
            OR: [{ participant1Id: user.id }, { participant2Id: user.id }],
        };
        await tx.message.deleteMany({ where: { conversation: conversationWhere } });
        await tx.conversation.deleteMany({ where: conversationWhere });

        // 3. Delete Service Requests (Sent by user)
        await tx.serviceRequest.deleteMany({ where: { clientId: user.id } });

        // 4. Delete Reviews given
        await tx.review.deleteMany({ where: { authorId: user.id } });

        // 5. Delete Job Applications (Sent by user)
        await tx.jobApplication.deleteMany({ where: { applicantId: user.id } });

        // 6. Delete Job Alerts
        await tx.jobAlert.deleteMany({ where: { userId: user.id } });

        await tx.savedPost.deleteMany({ where: { post: { authorId: user.id } } });
        await tx.post.deleteMany({ where: { authorId: user.id } });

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

        await tx.demandResponse.deleteMany({ where: { request: { clientId: user.id } } });
        await tx.demandRequest.deleteMany({ where: { clientId: user.id } });

        // 9. Delete Oficios and related data
        for (const oficio of user.oficios) {
            await tx.jobApplication.deleteMany({ where: { vacante: { oficioId: oficio.id } } });
            await tx.savedVacante.deleteMany({ where: { vacante: { oficioId: oficio.id } } });
            await tx.vacante.deleteMany({ where: { oficioId: oficio.id } });
            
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
            await tx.conversation.deleteMany({ where: { oficioId: oficio.id } });
            await tx.savedPost.deleteMany({ where: { post: { oficioId: oficio.id } } });
            await tx.post.deleteMany({ where: { oficioId: oficio.id } });
            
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
    return NextResponse.json(
      { error: "Error al eliminar cuenta." },
      { status: 500 }
    );
  }
}

