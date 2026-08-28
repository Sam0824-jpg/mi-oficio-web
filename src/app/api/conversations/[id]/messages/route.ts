import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { sendNewMessageEmail } from "@/lib/email";
import { clampLimit } from "@/lib/cursor";
import { parseBody } from "@/lib/parse-body";
import { createMessageBody } from "@/lib/schemas";

// GET: List messages for a conversation
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const conversationId = parseInt(id);
    const { searchParams } = new URL(req.url);
    const afterId = parseInt(searchParams.get("afterId") || "", 10);
    const beforeId = parseInt(searchParams.get("beforeId") || "", 10);
    const limit = clampLimit(searchParams.get("limit"), 50, 100);
    const prisma = getPrisma();

    // Verify membership
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      select: {
        id: true,
        participant1Id: true,
        participant2Id: true,
        oficioId: true,
        lastMessageAt: true,
      }
    });

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    if (conversation.participant1Id !== userId && conversation.participant2Id !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const senderSelect = { sender: { select: { id: true, name: true } } } as const;

    if (Number.isFinite(afterId) && afterId >= 0) {
      const messages = await prisma.message.findMany({
        where: { conversationId, id: { gt: afterId } },
        orderBy: { id: "asc" },
        take: limit,
        include: senderSelect,
      });
      return NextResponse.json({ messages, hasMore: false });
    }

    if (Number.isFinite(beforeId) && beforeId > 0) {
      const older = await prisma.message.findMany({
        where: { conversationId, id: { lt: beforeId } },
        orderBy: { id: "desc" },
        take: limit + 1,
        include: senderSelect,
      });
      const hasMore = older.length > limit;
      const page = hasMore ? older.slice(0, limit) : older;
      return NextResponse.json({
        messages: page.reverse(),
        hasMore,
      });
    }

    const latest = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { id: "desc" },
      take: limit + 1,
      include: senderSelect,
    });
    const hasMore = latest.length > limit;
    const page = hasMore ? latest.slice(0, limit) : latest;

    return NextResponse.json({
        conversation,
        messages: page.reverse(),
        hasMore,
    });

  } catch (error) {
    console.error("Error GET /messages:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST: Send a message
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const conversationId = parseInt(id, 10);
    if (!Number.isFinite(conversationId)) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }
    const parsed = parseBody(createMessageBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { content } = parsed.data;

    const prisma = getPrisma();

    // Verify membership
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        participant1: { select: { id: true, name: true, email: true } },
        participant2: { select: { id: true, name: true, email: true } }
      }
    });

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    if (conversation.participant1Id !== userId && conversation.participant2Id !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: userId,
        content
      }
    });

    // Send email notification
    try {
        const recipientId = conversation.participant1Id === userId ? conversation.participant2Id : conversation.participant1Id;
        const recipient = conversation.participant1Id === userId ? conversation.participant2 : conversation.participant1;
        const sender = conversation.participant1Id === userId ? conversation.participant1 : conversation.participant2;

        if (recipient && recipient.email && sender) {
            await sendNewMessageEmail(
                recipient.email,
                sender.name || "Un usuario",
                content
            );
        }
    } catch (emailError) {
        console.error("Error sending message notification:", emailError);
        // Don't fail the request if email fails
    }

    // Update conversation timestamp
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date() }
    });

    return NextResponse.json(message);

  } catch (error) {
    console.error("Error POST /messages:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
