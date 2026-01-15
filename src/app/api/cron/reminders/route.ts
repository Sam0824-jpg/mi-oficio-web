import { NextResponse } from 'next/server';
// Force TS re-check
import { prisma } from '@/lib/prisma';
import { sendAppointmentReminderEmail } from '@/lib/email';
import { addDays, startOfDay, endOfDay } from 'date-fns';

export const dynamic = 'force-dynamic'; // Prevent caching

export async function GET(request: Request) {
    try {
        const now = new Date();

        // Find ALL active scheduled requests
        console.log(`[Cron] Checking reminders at ${now.toISOString()}...`);
        
        // We filter in memory for complex date logic, or strictly query broad range
        // For performance, let's fetch requests scheduled in the future (or recent past for missed reminders)
         const activeRequests = await prisma.serviceRequest.findMany({
            where: {
                status: 'SCHEDULED',
                scheduledDate: {
                    gte: now // Only future or very recent
                }
            },
            include: {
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
            if (!req.scheduledDate || !req.notificationPreferences) continue;

            let preferences;
            try {
                preferences = JSON.parse(req.notificationPreferences);
            } catch (e) {
                continue;
            }

            const options = preferences.options || [];
            const custom = preferences.custom;
            
            // Calculate target times for each option
            const targetReminders = [];

            if (options.includes("1_week")) targetReminders.push({ id: "1_week", ms: 7 * 24 * 60 * 60 * 1000 });
            if (options.includes("1_month")) targetReminders.push({ id: "1_month", ms: 30 * 24 * 60 * 60 * 1000 }); // Approx
            if (options.includes("1_day")) targetReminders.push({ id: "1_day", ms: 24 * 60 * 60 * 1000 });
            if (options.includes("1_hour")) targetReminders.push({ id: "1_hour", ms: 60 * 60 * 1000 });
            if (options.includes("5_min")) targetReminders.push({ id: "5_min", ms: 5 * 60 * 1000 });

            if (options.includes("custom") && custom) {
                let ms = 0;
                const value = parseInt(custom.value);
                if (custom.unit === 'days') ms = value * 24 * 60 * 60 * 1000;
                if (custom.unit === 'hours') ms = value * 60 * 60 * 1000;
                if (custom.unit === 'minutes') ms = value * 60 * 1000;
                
                if (ms > 0) targetReminders.push({ id: "custom", ms });
            }

            const timeUntilService = new Date(req.scheduledDate).getTime() - now.getTime();

            for (const reminder of targetReminders) {
                // Logic: If timeUntilService is LESS than reminder time, AND we haven't sent it yet
                // But also not TOO late (e.g. don't send 1 week reminder 5 mins before)
                // Let's say window is within 1 hour of the target time? Or just "<=" logic?
                // Ideally: If now >= (scheduled - reminder_time) 
                
                const triggerTime = new Date(req.scheduledDate).getTime() - reminder.ms;
                
                // Debug log
                // console.log(`[Cron] Req ${req.id} (${req.scheduledDate}) - Reminder ${reminder.id} - Trigger: ${new Date(triggerTime).toISOString()} - Now: ${now.toISOString()}`);

                // Skip if trigger was more than 24 hours ago (Stale/Missed)
                // This prevents sending "1 week before" reminders if the appointment was created yesterday for tomorrow.
                if (now.getTime() - triggerTime > 24 * 60 * 60 * 1000) {
                     // console.log(`[Cron] Skipping stale reminder ${reminder.id} for req ${req.id}`);
                     continue;
                }

                // If CURRENT time is AFTER the trigger time
                if (now.getTime() >= triggerTime) {
                    
                    // CHECK LOG: Has this specific reminder been sent?
                    if (!req.remindersLog.includes(reminder.id)) {
                        
                        try {
                            // Send Emails
                            await sendAppointmentReminderEmail(
                                req.client.email,
                                req.client.name,
                                req.oficio.titulo,
                                req.scheduledDate,
                                req.oficio.owner.name,
                                reminder.id === 'custom' ? 'Personalizado' : reminder.id.replace('_', ' ') // Label
                            );

                            await sendAppointmentReminderEmail(
                                req.oficio.owner.email,
                                req.oficio.owner.name,
                                req.oficio.titulo,
                                req.scheduledDate,
                                req.client.name,
                                reminder.id === 'custom' ? 'Personalizado' : reminder.id.replace('_', ' ')
                            );

                            // Update DB
                            await prisma.serviceRequest.update({
                                where: { id: req.id },
                                data: {
                                    remindersLog: { push: reminder.id },
                                    // Keep old boolean for backward compatibility/dashboard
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
        // PART 2: POST-SERVICE RATING REMINDERS (UNCHANGED)
        // =================================================================
        
        const yesterday = addDays(now, -1);
        const startOfYesterday = startOfDay(yesterday);
        const endOfYesterday = endOfDay(yesterday);

        const pastRequests = await prisma.serviceRequest.findMany({
            where: {
                status: { in: ['SCHEDULED', 'COMPLETED'] },
                scheduledDate: {
                   gte: startOfYesterday,
                   lte: endOfYesterday
                },
                ratingReminderSent: false
            },
            include: {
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
        const { sendRateProfessionalEmail } = await import('@/lib/email');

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

        return NextResponse.json({
            success: true,
            remindersSent: sentCount,
            errors
        });

    } catch (error) {
        console.error("Cron job error:", error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
