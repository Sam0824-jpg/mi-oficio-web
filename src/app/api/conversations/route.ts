import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const SECRET_KEY = process.env.JWT_SECRET || "secreto_super_seguro";

import { getCurrentUserId } from "@/lib/auth";

// GET: List all conversations for the current user
export async function GET(req: Request) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const oficioIdParam = searchParams.get("oficioId");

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
      where,
      include: {
        oficio: {
            select: { titulo: true, logo: true, ownerId: true }
        },
        participant1: {
          select: { 
            id: true, 
            name: true, 
            email: true, 
            image: true, 
            role: true
          }
        },
        participant2: {
          select: { 
            id: true, 
            name: true, 
            email: true, 
            image: true, 
            role: true
          }
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      },
      orderBy: {
        lastMessageAt: 'desc'
      }
    });

    // Format response to be friendlier
    const formatted = conversations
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
      .filter(Boolean); // Remove nulls

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Error GET /conversations:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST: Create (or get existing) conversation with a user
export async function POST(req: Request) {
  try {
    const userId = await getCurrentUserId();
    console.log("DEBUG POST /conversations - userId:", userId);
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { targetUserId, oficioId } = body;

    if (!targetUserId) {
      return NextResponse.json({ error: "Target user ID required" }, { status: 400 });
    }

    if (userId === targetUserId) {
        return NextResponse.json({ error: "Cannot chat with yourself" }, { status: 400 });
    }

    const prisma = getPrisma();

    // Ensure consistent ordering for unique constraint (p1 < p2)
    const p1 = userId < targetUserId ? userId : targetUserId;
    const p2 = userId < targetUserId ? targetUserId : userId;
    
    const targetOficioId = oficioId ? parseInt(oficioId) : null;

    // Check if exists using findFirst (to handle composite with null gracefully)
    let conversation = await prisma.conversation.findFirst({
      where: {
          participant1Id: p1,
          participant2Id: p2,
          oficioId: targetOficioId
      }
    });
    
    // --- CHAT PERMISSION CHECK ---
    const { getUserActivePlan, getSubscriptionFeatures } = await import("@/lib/permissions");
    
    // Check Initiator (Sender) Permission
    const sender = await prisma.user.findUnique({ 
        where: { id: userId }, 
        include: { subscriptions: true } 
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
      conversation = await prisma.conversation.create({
        data: {
          participant1Id: p1,
          participant2Id: p2,
          oficioId: targetOficioId
        }
      });
    }

    return NextResponse.json(conversation);

  } catch (error) {
    console.error("Error POST /conversations:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
