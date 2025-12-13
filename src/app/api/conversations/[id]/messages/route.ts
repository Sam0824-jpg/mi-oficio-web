import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { sendNewMessageEmail } from "@/lib/email";

const SECRET_KEY = process.env.JWT_SECRET || "secreto_super_seguro";

// GET: List messages for a conversation
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const conversationId = parseInt(id);
    const prisma = getPrisma();

    // Verify membership
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        participant1: { select: { id: true, name: true } },
        participant2: { select: { id: true, name: true } }
      }
    });

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    if (conversation.participant1Id !== userId && conversation.participant2Id !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: {
          select: { id: true, name: true }
        }
      }
    });

    return NextResponse.json({
        conversation,
        messages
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
    const conversationId = parseInt(id);
    const body = await req.json();
    const { content } = body;

    if (!content) {
      return NextResponse.json({ error: "Content required" }, { status: 400 });
    }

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

    // Send email notification
    const recipient = conversation.participant1Id === userId ? conversation.participant2 : conversation.participant1;
    const sender = conversation.participant1Id === userId ? conversation.participant1 : conversation.participant2;

    if (recipient.email) {
        try {
            const { sendNewMessageEmail } = await import("@/lib/email");
            await sendNewMessageEmail(recipient.email, sender.name || "Usuario", content);
        } catch (emailError) {
            console.error("Error sending email notification:", emailError);
            // Don't fail the request if email fails
        }
    }

    return NextResponse.json(message);

  } catch (error) {
    console.error("Error POST /messages:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
