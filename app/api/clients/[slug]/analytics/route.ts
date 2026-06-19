// app/api/clients/[slug]/analytics/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ConversationStatus } from "@prisma/client";
import { verifySession } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const client = await prisma.client.findUnique({
      where: { slug },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const clientId = client.id;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // Calculate metrics in a single database run
    const [
      totalLeads,
      newLeadsToday,
      openConversations,
      humanConversations,
      closedConversations,
      recentConversations,
      aiOutCount,
      inCount,
    ] = await prisma.$transaction([
      // Total leads
      prisma.lead.count({ where: { clientId } }),
      // New leads today
      prisma.lead.count({
        where: {
          clientId,
          createdAt: { gte: todayStart },
        },
      }),
      // Conversations in OPEN mode
      prisma.conversation.count({
        where: { clientId, status: ConversationStatus.OPEN },
      }),
      // Conversations in HUMAN mode
      prisma.conversation.count({
        where: { clientId, status: ConversationStatus.HUMAN },
      }),
      // Conversations in CLOSED mode
      prisma.conversation.count({
        where: { clientId, status: ConversationStatus.CLOSED },
      }),
      // 5 most recent conversations
      prisma.conversation.findMany({
        where: { clientId },
        take: 5,
        orderBy: { lastMessageAt: "desc" },
        include: {
          lead: {
            select: {
              name: true,
              phone: true,
              status: true,
            },
          },
          messages: {
            orderBy: { timestamp: "desc" },
            take: 1,
          },
        },
      }),
      // AI response count
      prisma.message.count({
        where: {
          conversation: { clientId },
          sender: "AI",
          direction: "OUT",
        },
      }),
      // Incoming message count
      prisma.message.count({
        where: {
          conversation: { clientId },
          direction: "IN",
        },
      }),
    ]);

    // Calculate real response rate
    const responseRate =
      inCount > 0 ? Number((aiOutCount / inCount).toFixed(2)) : 0.0;

    return NextResponse.json({
      metrics: {
        totalLeads,
        newLeadsToday,
        activeChats: openConversations + humanConversations,
        takeoverCount: humanConversations,
        responseRate,
      },
      statusDistribution: {
        OPEN: openConversations,
        HUMAN: humanConversations,
        CLOSED: closedConversations,
      },
      recentConversations,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
