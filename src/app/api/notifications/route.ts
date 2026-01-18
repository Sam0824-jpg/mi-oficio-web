import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";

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
        const limit = parseInt(searchParams.get('limit') || '50');
        const offset = parseInt(searchParams.get('offset') || '0');

        const where = {
            userId: user.id,
            ...(unreadOnly ? { read: false } : {})
        };

        // Fetch notifications with pagination
        const [notifications, totalCount, unreadCount] = await Promise.all([
            prisma.notification.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                take: limit,
                skip: offset
            }),
            prisma.notification.count({ where: { userId: user.id } }),
            prisma.notification.count({ where: { userId: user.id, read: false } })
        ]);

        return NextResponse.json({
            notifications,
            totalCount,
            unreadCount,
            hasMore: offset + limit < totalCount
        });

    } catch (error: any) {
        console.error("Error fetching notifications:", error);
        return NextResponse.json({ error: `Error: ${error.message}` }, { status: 500 });
    }
}

// PUT /api/notifications - Mark notification(s) as read/unread
export async function PUT(req: Request) {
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

        const body = await req.json();
        const { notificationIds, read, markAllAsRead } = body;

        if (markAllAsRead) {
            // Mark all user's notifications as read
            await prisma.notification.updateMany({
                where: { userId: user.id },
                data: { read: true }
            });

            return NextResponse.json({ success: true, message: "All notifications marked as read" });
        }

        if (!notificationIds || !Array.isArray(notificationIds)) {
            return NextResponse.json({ error: "notificationIds array is required" }, { status: 400 });
        }

        // Update specific notifications
        await prisma.notification.updateMany({
            where: {
                id: { in: notificationIds },
                userId: user.id // Security: ensure user owns these notifications
            },
            data: { read: read !== undefined ? read : true }
        });

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error("Error updating notifications:", error);
        return NextResponse.json({ error: `Error: ${error.message}` }, { status: 500 });
    }
}

// DELETE /api/notifications - Delete notification(s)
export async function DELETE(req: Request) {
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

        const { searchParams } = new URL(req.url);
        const notificationIdsParam = searchParams.get('ids');
        
        if (!notificationIdsParam) {
            return NextResponse.json({ error: "ids parameter is required" }, { status: 400 });
        }

        const notificationIds = notificationIdsParam.split(',').map(id => parseInt(id));

        await prisma.notification.deleteMany({
            where: {
                id: { in: notificationIds },
                userId: user.id // Security: ensure user owns these notifications
            }
        });

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error("Error deleting notifications:", error);
        return NextResponse.json({ error: `Error: ${error.message}` }, { status: 500 });
    }
}
