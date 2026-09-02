import { NextResponse } from 'next/server';
// Force TS re-check
import { prisma } from '@/lib/prisma';
import { sendAppointmentReminderEmail } from '@/lib/email';
import { isAuthorizedCron } from '@/lib/cron';
import { enforceExpiredGracePeriods } from '@/lib/grace-period';

export const dynamic = 'force-dynamic'; // Prevent caching

export async function GET(request: Request) {
    if (!isAuthorizedCron(request)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const now = new Date();

        // Find ALL active scheduled requests
        console.log(`[Cron] Checking reminders at ${now.toISOString()}...`);
        
        // We filter in memory for complex date logic, or strictly query broad range
        // For performance, let's fetch requests scheduled in the future (or recent past for missed reminders)
        const reminderHorizon = new Date(now.getTime() + 36 * 60 * 60 * 1000);
         const activeRequests = await prisma.serviceRequest.findMany({
            where: {
                status: 'SCHEDULED',
                scheduledDate: {
                    gte: now,
                    lte: reminderHorizon,
                }
            },
            take: 200,
            select: {
                id: true,
                scheduledDate: true,
                remindersLog: true,
                client: { select: { name: true, email: true } },
                oficio: {
                    select: {
                        titulo: true,
                        owner: { select: { name: true, email: true } }
                    }
                }
            }
        });

        let sentCount = 0;
        const errors = [];

        for (const req of activeRequests) {
            if (!req.scheduledDate) continue;

            // User requested ONLY 1 day before reminder automatically
            // ignoring specific preferences for now, enforcing 1_day global rule.
            
            const targetReminders = [
                { id: "1_day", ms: 24 * 60 * 60 * 1000 }
            ];

            const timeUntilService = new Date(req.scheduledDate).getTime() - now.getTime();

            for (const reminder of targetReminders) {
                // Logic: Trigger if we are within the window of (Target Time)
                // We want to send it roughly 24 hours before.
                // Trigger time = Scheduled - 24h.
                // If Now >= Trigger Time, send it.
                
                const triggerTime = new Date(req.scheduledDate).getTime() - reminder.ms;
                
                // Skip if trigger was more than 24 hours ago (Stale/Missed)
                if (now.getTime() - triggerTime > 24 * 60 * 60 * 1000) {
                     continue;
                }

                // If CURRENT time is AFTER the trigger time
                if (now.getTime() >= triggerTime) {
                    
                    // CHECK LOG: Has this specific reminder been sent?
                    // We use "1_day" as the ID.
                    if (!req.remindersLog.includes(reminder.id)) {
                        
                        try {
                            // Send Emails
                            await sendAppointmentReminderEmail(
                                req.client.email,
                                req.client.name,
                                req.oficio.titulo,
                                req.scheduledDate,
                                req.oficio.owner.name,
                                'Mañana' // Hardcoded label as it's always 1 day before
                            );

                            await sendAppointmentReminderEmail(
                                req.oficio.owner.email,
                                req.oficio.owner.name,
                                req.oficio.titulo,
                                req.scheduledDate,
                                req.client.name,
                                'Mañana'
                            );

                            // Update DB
                            await prisma.serviceRequest.update({
                                where: { id: req.id },
                                data: {
                                    remindersLog: { push: reminder.id },
                                    reminderSent: true 
                                }
                            });
                            
                            sentCount++;
                            
                        } catch (err) {
                            console.error(`Failed to send reminder ${reminder.id} for req ${req.id}`, err);
                            errors.push({ id: req.id, reminder: reminder.id, error: String(err) });
                        }
                    }
                }
            }
        }

        // =================================================================
        // PART 2: POST-SERVICE RATING REMINDERS
        // =================================================================
        
        // Update: Send 2 hours after scheduled time (instead of 24h)
        const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
        const ratingLookback = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        const pastRequests = await prisma.serviceRequest.findMany({
            where: {
                status: { in: ['SCHEDULED', 'COMPLETED'] },
                scheduledDate: {
                   lte: twoHoursAgo,
                   gte: ratingLookback,
                },
                ratingReminderSent: false
            },
            take: 100,
            select: {
                id: true,
                client: { select: { name: true, email: true } },
                oficio: {
                    select: {
                        id: true,
                        titulo: true,
                        owner: { select: { id: true, name: true } }
                    }
                }
            }
        });

        // Dynamic import to avoid circular dep issues if any
        const { sendRateProfessionalEmail, sendTrialEndingEmail } = await import('@/lib/email');

        for (const req of pastRequests) {
            try {
                await sendRateProfessionalEmail(
                    req.client.email,
                    req.client.name,
                    req.oficio.titulo,
                    req.oficio.owner.name,
                    req.oficio.owner.id,
                    `${process.env.NEXT_PUBLIC_APP_URL}/profile/${req.oficio.owner.id}?oficioId=${req.oficio.id}`
                );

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

        // =================================================================
        // PART 3: TRIAL ENDING FALLBACK (Redundancy for Webhook)
        // =================================================================
        // We check for subscriptions that are trialing and end in <= 3 days.
        // We use the Notification table to ensure we don't spam.
        
        const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
        
        const endingTrials = await prisma.subscription.findMany({
            where: {
                status: 'trialing',
                currentPeriodEnd: {
                    lte: threeDaysFromNow,
                    gte: now
                }
            },
            select: {
                userId: true,
                currentPeriodEnd: true,
                user: { select: { email: true, name: true } },
            },
            take: 100,
            orderBy: { currentPeriodEnd: "asc" },
        });

        // =================================================================
        // PART 4: GRACE PERIOD DOWNGRADE (antes vivía en GET /api/users/me)
        // =================================================================
        const grace = await enforceExpiredGracePeriods(now);

        for (const sub of endingTrials) {
            if (!sub.user?.email || !sub.currentPeriodEnd) continue;

            // Check if we already sent "TRIAL_ENDING" notification recently (e.g. in last 7 days)
            const alreadyNotified = await prisma.notification.findFirst({
                where: {
                    userId: sub.userId,
                    type: 'TRIAL_ENDING',
                    createdAt: {
                        gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
                    }
                },
                select: { id: true },
            });

            if (!alreadyNotified) {
                try {
                    console.log(`[Cron] Sending trial ending fallback to user ${sub.userId}`);
                    await sendTrialEndingEmail(
                        sub.user.email, 
                        sub.user.name || 'Usuario', 
                        sub.currentPeriodEnd
                    );
                    sentCount++;
                } catch (e) {
                    console.error("Trial warning email failed", e);
                    errors.push({ id: sub.userId, type: 'trial_warning', error: String(e) });
                }
            }
        }

        return NextResponse.json({
            success: true,
            remindersSent: sentCount,
            grace,
            errors
        });

    } catch (error) {
        console.error("Cron job error:", error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
