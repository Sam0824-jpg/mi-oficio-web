import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

import { getCurrentUserId, requireVerifiedUser } from "@/lib/auth";
import { parseBody } from "@/lib/parse-body";
import { createConversationBody } from "@/lib/schemas";
import { clampLimit, olderThanCursor, takePage } from "@/lib/cursor";
import { isUniqueConstraintError } from "@/lib/prisma-error";

// GET: List all conversations for the current user
export async function GET(req: Request) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const oficioIdParam = searchParams.get("oficioId");
    const limit = clampLimit(searchParams.get("limit"), 30, 80);

    const prisma = getPrisma();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {
        OR: [
          { participant1Id: userId },
          { participant2Id: userId }
        ]
    };

    if (oficioIdParam) {
        where.oficioId = parseInt(oficioIdParam);
    }

    const conversations = await prisma.conversation.findMany({
      where: { AND: [where, olderThanCursor(searchParams.get("cursor"), "lastMessageAt")] },
      take: limit + 1,
      select: {
        id: true,
        participant1Id: true,
        participant2Id: true,
        updatedAt: true,
        lastMessageAt: true,
        oficio: {
            select: { titulo: true, logo: true, ownerId: true }
        },
        participant1: {
          select: { 
            id: true, 
            name: true, 
            image: true, 
            role: true
          }
        },
        participant2: {
          select: { 
            id: true, 
            name: true, 
            image: true, 
            role: true
          }
        },
        messages: {
          select: { content: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      },
      orderBy: [{ lastMessageAt: "desc" }, { id: "desc" }],
    });

    const page = takePage(conversations, limit, (c) => ({ id: c.id, at: c.lastMessageAt }));
    const formatted = page.items
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((conv: any) => {
        const otherUser = conv.participant1Id === userId ? conv.participant2 : conv.participant1;
        
        // Filter out if otherUser is null (e.g. deleted user)
        if (!otherUser) return null;

        // Default to user name/image
        let displayName = otherUser.name;
        let displayImage = otherUser.image;

        // If conversation is linked to a specific Oficio AND otherUser is the OWNER of that Oficio
        // Then show the Business Branding (Title & Logo)
        // Otherwise (if otherUser is a client or another pro messaging the business), show Personal Info
        if (conv.oficio && conv.oficio.ownerId === otherUser.id) {
            displayName = conv.oficio.titulo;
            displayImage = conv.oficio.logo || otherUser.image;
        }

        return {
          id: conv.id,
          otherUser: {
            ...otherUser,
            name: displayName,
            image: displayImage
          },
          lastMessage: conv.messages[0] || null,
          updatedAt: conv.updatedAt
        };
      })
      .filter(Boolean);

    return NextResponse.json({
      items: formatted,
      hasMore: page.hasMore,
      nextCursor: page.nextCursor,
    });
  } catch (error) {
    console.error("Error GET /conversations:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST: Create (or get existing) conversation with a user
export async function POST(req: Request) {
  try {
    const authz = await requireVerifiedUser();
    if (!authz.ok) return authz.response;
    const userId = authz.userId;

    const parsed = parseBody(createConversationBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { targetUserId, oficioId } = parsed.data;

    if (userId === targetUserId) {
        return NextResponse.json({ error: "Cannot chat with yourself" }, { status: 400 });
    }

    const prisma = getPrisma();

    const p1 = userId < targetUserId ? userId : targetUserId;
    const p2 = userId < targetUserId ? targetUserId : userId;

    const targetOficioId = oficioId ?? null;

    // Check if exists using findFirst (to handle composite with null gracefully)
    const conversationSelect = {
      id: true,
      participant1Id: true,
      participant2Id: true,
      oficioId: true,
    } as const;

    let conversation = await prisma.conversation.findFirst({
      where: {
          participant1Id: p1,
          participant2Id: p2,
          oficioId: targetOficioId
      },
      select: conversationSelect,
    });
    
    // --- CHAT PERMISSION CHECK ---
    const { getUserActivePlan, getSubscriptionFeatures } = await import("@/lib/permissions");
    
    // Check Initiator (Sender) Permission
    const sender = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            subscriptions: {
                select: { planType: true, status: true, currentPeriodEnd: true },
            },
        },
    });
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const senderPlan = getUserActivePlan(sender as any);
    const senderFeatures = getSubscriptionFeatures(senderPlan);
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (!(senderFeatures as any).canUseChat) {
         return NextResponse.json({ 
            error: "Tu plan actual no incluye la función de chat. Actualiza tu plan." 
        }, { status: 403 });
    }
    // -----------------------------

    if (!conversation) {
      try {
        conversation = await prisma.conversation.create({
          data: {
            participant1Id: p1,
            participant2Id: p2,
            oficioId: targetOficioId
          },
          select: conversationSelect,
        });
      } catch (error) {
        if (!isUniqueConstraintError(error)) throw error;
        conversation = await prisma.conversation.findFirst({
          where: {
            participant1Id: p1,
            participant2Id: p2,
            oficioId: targetOficioId
          },
          select: conversationSelect,
        });
        if (!conversation) throw error;
      }
    }

    return NextResponse.json(conversation);

  } catch (error) {
    console.error("Error POST /conversations:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
