import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const SECRET_KEY = process.env.JWT_SECRET || "secreto_super_seguro";

import { getCurrentUserId } from "@/lib/auth";

// GET: List all conversations for the current user
export async function GET() {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const prisma = getPrisma();

    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [
          { participant1Id: userId },
          { participant2Id: userId }
        ]
      },
      include: {
        participant1: {
          select: { 
            id: true, 
            name: true, 
            email: true, 
            image: true, 
            role: true,
            oficios: {
                select: { titulo: true, logo: true },
                take: 1
            }
          }
        },
        participant2: {
          select: { 
            id: true, 
            name: true, 
            email: true, 
            image: true, 
            role: true,
            oficios: {
                select: { titulo: true, logo: true },
                take: 1
            }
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

        // Use business profile if they are an OWNER and have an oficio
        let displayName = otherUser.name;
        let displayImage = otherUser.image;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if (otherUser.role === 'OWNER' && (otherUser as any).oficios && (otherUser as any).oficios.length > 0) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const oficio = (otherUser as any).oficios[0];
            displayName = oficio.titulo;
            displayImage = oficio.logo || otherUser.image;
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
      // Debugging why auth fails
      const headers = Object.fromEntries(req.headers);
      console.log("DEBUG POST /conversations - Headers:", JSON.stringify(headers, null, 2));
      // We can't easily log the session here without importing auth(), but getCurrentUserId uses it.
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { targetUserId } = body;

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

    // Check if exists
    let conversation = await prisma.conversation.findUnique({
      where: {
        participant1Id_participant2Id: {
          participant1Id: p1,
          participant2Id: p2
        }
      }
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          participant1Id: p1,
          participant2Id: p2
        }
      });
    }

    return NextResponse.json(conversation);

  } catch (error) {
    console.error("Error POST /conversations:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
