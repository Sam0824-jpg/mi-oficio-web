import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendAppointmentReminderEmail } from '@/lib/email';
import { addDays, startOfDay, endOfDay } from 'date-fns';

export const dynamic = 'force-dynamic'; // Prevent caching

export async function GET(request: Request) {
    try {
        // Optional: Add authorization check here
        // const authHeader = request.headers.get('authorization');
        // if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
        //     return new NextResponse('Unauthorized', { status: 401 });
        // }

        const now = new Date();
        const tomorrow = addDays(now, 1);
        const startOfTomorrow = startOfDay(tomorrow);
        const endOfTomorrow = endOfDay(tomorrow);

        // Find scheduled requests for tomorrow that haven't been reminded yet
        const upcomingRequests = await prisma.serviceRequest.findMany({
            where: {
                status: 'SCHEDULED',
                scheduledDate: {
                    gte: startOfTomorrow,
                    lte: endOfTomorrow
                },
                reminderSent: false
            },
            include: {
                client: {
                    select: { name: true, email: true }
                },
                oficio: {
                    select: {
                        titulo: true,
                        owner: {
                            select: { name: true, email: true }
                        }
                    }
                }
            }
        });

        if (upcomingRequests.length === 0) {
            return NextResponse.json({ message: 'No reminders to send', count: 0 });
        }

        let sentCount = 0;
        const errors = [];

        // Send emails and mark as sent
        for (const req of upcomingRequests) {
            if (!req.scheduledDate) continue;

            try {
                // 1. Send to Client
                await sendAppointmentReminderEmail(
                    req.client.email,
                    req.client.name,
                    req.oficio.titulo,
                    req.scheduledDate,
                    req.oficio.owner.name // "Other party" is the Professional/Owner
                );

                // 2. Send to Professional (Owner)
                await sendAppointmentReminderEmail(
                    req.oficio.owner.email,
                    req.oficio.owner.name,
                    req.oficio.titulo, // Service Title
                    req.scheduledDate,
                    req.client.name // "Other party" is the Client
                );

                // 3. Mark as sent
                await prisma.serviceRequest.update({
                    where: { id: req.id },
                    data: { reminderSent: true }
                });

                sentCount++;
            } catch (error) {
                console.error(`Failed to send reminder for request ${req.id}:`, error);
                errors.push({ id: req.id, error: String(error) });
            }
        }

        // =================================================================
        // PART 2: POST-SERVICE RATING REMINDERS (1 Day After)
        // =================================================================
        
        // Find services scheduled for YESTERDAY (and rating reminder not sent)
        const yesterday = addDays(now, -1);
        const startOfYesterday = startOfDay(yesterday);
        const endOfYesterday = endOfDay(yesterday);

        const pastRequests = await prisma.serviceRequest.findMany({
            where: {
                status: 'SCHEDULED', // Or COMPLETED if you manually mark them
                scheduledDate: {
                   gte: startOfYesterday,
                   lte: endOfYesterday
                },
                ratingReminderSent: false
            },
            include: {
                client: {
                    select: { name: true, email: true }
                },
                oficio: {
                    select: {
                        id: true,
                        titulo: true,
                        owner: {
                            select: { id: true, name: true }
                        }
                    }
                }
            }
        });

        const { sendRateProfessionalEmail } = await import('@/lib/email');

        for (const req of pastRequests) {
            try {
                // Send email to client only
                await sendRateProfessionalEmail(
                    req.client.email,
                    req.client.name,
                    req.oficio.titulo,
                    req.oficio.owner.name,
                    req.oficio.owner.id, // We need Owner ID for profile URL: /profile/[ownerId]
                                         // Or Oficio ID if the link uses ?oficioId param. 
                                         // sendRateProfessionalEmail template uses /profile/${oficioId}, 
                                         // but usually it's /profile/${ownerId}?oficioId=${oficioId}.
                                         // Let's adjust the call or the email function. 
                                         // The email function I just wrote uses /profile/${oficioId} as the link param.
                                         // But profiles are /profile/[userId].
                                         // I should pass the construct URL: `${APP_URL}/profile/${req.oficio.owner.id}?oficioId=${req.oficio.id}`
                    `${process.env.NEXT_PUBLIC_APP_URL}/profile/${req.oficio.owner.id}?oficioId=${req.oficio.id}`
                );

                // Mark as sent
                await prisma.serviceRequest.update({
                    where: { id: req.id },
                    data: { ratingReminderSent: true }
                });

                sentCount++;
            } catch (error) {
                console.error(`Failed to send rating reminder for request ${req.id}:`, error);
                errors.push({ id: req.id, type: 'rating_reminder', error: String(error) });
            }
        }

        return NextResponse.json({
            success: true,
            processed: upcomingRequests.length,
            sent: sentCount,
            errors
        });

    } catch (error) {
        console.error("Cron job error:", error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
