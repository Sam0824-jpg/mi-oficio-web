
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getUserActivePlan, getSubscriptionFeatures } from "@/lib/permissions";
import { sendRepostFailedEmail } from "@/lib/email";
import { isAuthorizedCron } from "@/lib/cron";

export const dynamic = 'force-dynamic'; // Ensure not cached

export async function GET(req: Request) {
    if (!isAuthorizedCron(req)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const prisma = getPrisma();
        const now = new Date();

        const dueSchedules = await prisma.scheduledRepost.findMany({
            where: {
                nextRunAt: { lte: now },
                isActive: true
            },
            include: {
                user: { include: { subscriptions: true } },
                sourceItem: true
            }
        });

        const results = [];

        for (const schedule of dueSchedules) {
            try {
                // Handle missing source item
                if (!schedule.sourceItem) {
                    await prisma.scheduledRepost.update({ where: { id: schedule.id }, data: { isActive: false } });
                    continue;
                }

                // Check Limits
                const plan = getUserActivePlan(schedule.user);
                const features = getSubscriptionFeatures(plan);
                // @ts-ignore
                const limit = features.maxProductUploadsPerWeek || 5; // Default fallback

                const oneWeekAgo = new Date();
                oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

                // Count uploads by this user in last week (CatalogItems)
                // Note: We need to count items in ALL oficios owned by this user
                const count = await prisma.catalogItem.count({
                    where: {
                        oficio: { ownerId: schedule.userId }, 
                        createdAt: { gte: oneWeekAgo }
                    }
                });

                // Calculate Next Run Time
                const nextRun = new Date(schedule.nextRunAt);
                // Simple increment logic
                if (schedule.frequencyUnit === 'WEEK') {
                    nextRun.setDate(nextRun.getDate() + (schedule.frequencyValue * 7));
                } else if (schedule.frequencyUnit === 'MONTH') {
                    nextRun.setMonth(nextRun.getMonth() + schedule.frequencyValue);
                }
                
                // If we missed multiple cycles, catch up to future
                const futureNow = new Date();
                while (nextRun <= futureNow) {
                     if (schedule.frequencyUnit === 'WEEK') nextRun.setDate(nextRun.getDate() + (schedule.frequencyValue * 7));
                     else nextRun.setMonth(nextRun.getMonth() + schedule.frequencyValue);
                }

                if (count >= limit) {
                    // FAIL: Quota exceeded
                    console.log(`User ${schedule.userId} exceeded limit (${count}/${limit}). Skipping repost.`);
                    await sendRepostFailedEmail(schedule.user.email, schedule.user.name, schedule.sourceItem.name, limit);
                    
                    // Update schedule to try next cycle
                    await prisma.scheduledRepost.update({
                        where: { id: schedule.id },
                        data: { nextRunAt: nextRun }
                    });
                    results.push({ id: schedule.id, status: 'skipped_limit' });
                } else {
                    // SUCCESS: Repost (Clone)
                    await prisma.catalogItem.create({
                        data: {
                            oficioId: schedule.sourceItem.oficioId,
                            name: schedule.sourceItem.name,
                            description: schedule.sourceItem.description,
                            brand: schedule.sourceItem.brand,
                            price: schedule.sourceItem.price,
                            imageUrl: schedule.sourceItem.imageUrl,
                            images: schedule.sourceItem.images,
                            condition: schedule.sourceItem.condition,
                            isProduct: schedule.sourceItem.isProduct,
                            status: "AVAILABLE",
                            batchId: null // Independent repost
                        }
                    });

                    // Update Schedule
                    await prisma.scheduledRepost.update({
                        where: { id: schedule.id },
                        data: { nextRunAt: nextRun }
                    });
                    results.push({ id: schedule.id, status: 'reposted' });
                }

            } catch (e) {
                console.error(`Error processing schedule ${schedule.id}`, e);
                results.push({ id: schedule.id, error: String(e) });
            }
        }

        return NextResponse.json({ processed: results.length, details: results });
    } catch (error) {
        console.error("Cron Error:", error);
        return NextResponse.json({ error: "Internal Error" }, { status: 500 });
    }
}
