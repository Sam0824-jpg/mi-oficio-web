import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";
import { clampLimit } from "@/lib/cursor";
import { requireUserId } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { updateNotificationsBody } from "@/lib/schemas";

// GET /api/notifications - Fetch user's notifications
export async function GET(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const prisma = getPrisma();
        const user = await prisma.user.findUnique({
            where: { email: session.user.email }
        });

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        // Get query parameters for pagination
        const { searchParams } = new URL(req.url);
        const unreadOnly = searchParams.get('unreadOnly') === 'true';
        const limit = clampLimit(searchParams.get('limit'), 50, 100);
        const cursorId = parseInt(searchParams.get('cursor') || '', 10);

        const where = {
            userId: user.id,
            ...(unreadOnly ? { read: false } : {}),
            ...(Number.isFinite(cursorId) && cursorId > 0 ? { id: { lt: cursorId } } : {}),
        };

        const [notifications, unreadCount] = await Promise.all([
            prisma.notification.findMany({
                where,
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                take: limit + 1,
            }),
            prisma.notification.count({ where: { userId: user.id, read: false } })
        ]);

        const hasMore = notifications.length > limit;
        const page = hasMore ? notifications.slice(0, limit) : notifications;
        const nextCursor = hasMore ? page[page.length - 1]?.id ?? null : null;

        return NextResponse.json({
            notifications: page,
            unreadCount,
            hasMore,
            nextCursor,
        });

    } catch (error: any) {
        console.error("Error fetching notifications:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

// PUT /api/notifications - Mark notification(s) as read/unread
export async function PUT(req: Request) {
    try {
        const authz = await requireUserId();
        if (!authz.ok) return authz.response;

        const parsed = parseBody(updateNotificationsBody, await req.json());
        if (!parsed.ok) return parsed.response;
        const { notificationIds, read, markAllAsRead } = parsed.data;

        const prisma = getPrisma();

        if (markAllAsRead) {
            await prisma.notification.updateMany({
                where: { userId: authz.userId },
                data: { read: true }
            });

            return NextResponse.json({ success: true, message: "All notifications marked as read" });
        }

        if (!notificationIds || notificationIds.length === 0) {
            return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
        }

        await prisma.notification.updateMany({
            where: {
                id: { in: notificationIds },
                userId: authz.userId
            },
            data: { read: read !== undefined ? read : true }
        });

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error("Error updating notifications:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

// DELETE /api/notifications - Delete notification(s)
export async function DELETE(req: Request) {
    try {
        const authz = await requireUserId();
        if (!authz.ok) return authz.response;

        const { searchParams } = new URL(req.url);
        const notificationIdsParam = searchParams.get('ids');

        if (!notificationIdsParam) {
            return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
        }

        const notificationIds = notificationIdsParam
            .split(',')
            .map(id => parseInt(id, 10))
            .filter(id => Number.isFinite(id) && id > 0);

        if (notificationIds.length === 0) {
            return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
        }

        const prisma = getPrisma();
        await prisma.notification.deleteMany({
            where: {
                id: { in: notificationIds },
                userId: authz.userId
            }
        });

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error("Error deleting notifications:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
