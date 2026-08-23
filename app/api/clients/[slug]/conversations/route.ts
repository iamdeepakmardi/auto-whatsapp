// app/api/clients/[slug]/conversations/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ConversationStatus, Prisma } from "@prisma/client";
import { verifySession } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "ALL"; // ALL, OPEN, HUMAN, CLOSED
    const query =
      searchParams.get("query") || searchParams.get("search") || "";

    const client = await prisma.client.findUnique({
      where: { slug },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const whereCondition: Prisma.ConversationWhereInput = {
      clientId: client.id,
    };

    if (status !== "ALL") {
      whereCondition.status = status as ConversationStatus;
    }

    if (query) {
      whereCondition.lead = {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { phone: { contains: query, mode: "insensitive" } },
        ],
      };
    }

    const conversations = await prisma.conversation.findMany({
      where: whereCondition,
      include: {
        lead: {
          select: {
            id: true,
            name: true,
            phone: true,
            status: true,
            notes: true,
          },
        },
        messages: {
          orderBy: { timestamp: "desc" },
          take: 1, // Get latest message
        },
        agentAssignment: {
          include: {
            agent: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: { lastMessageAt: "desc" },
    });

    const mapped = conversations.map((convo) => ({
      ...convo,
      lastMessageText: convo.messages[0]?.body || null,
      assignedAgentId: convo.agentAssignment?.agentId || null,
      agent: convo.agentAssignment?.agent || null,
    }));

    return NextResponse.json({ conversations: mapped });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
