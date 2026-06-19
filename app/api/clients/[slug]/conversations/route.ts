// app/api/clients/[slug]/conversations/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ConversationStatus } from "@prisma/client";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "ALL"; // ALL, OPEN, HUMAN, CLOSED

    const client = await prisma.client.findUnique({
      where: { slug },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const whereCondition: any = {
      clientId: client.id,
    };

    if (status !== "ALL") {
      whereCondition.status = status as ConversationStatus;
    }

    const conversations = await prisma.conversation.findMany({
      where: whereCondition,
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
          take: 1, // Get latest message
        },
        agentAssignment: {
          include: {
            agent: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: { lastMessageAt: "desc" },
    });

    return NextResponse.json({ conversations });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
