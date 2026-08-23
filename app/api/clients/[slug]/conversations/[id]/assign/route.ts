// app/api/clients/[slug]/conversations/[id]/assign/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifySession } from "@/lib/auth";

// POST: Assign conversation to an agent
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  try {
    const { slug, id: conversationId } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const client = await prisma.client.findUnique({
      where: { slug },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        clientId: client.id,
      },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 },
      );
    }

    const body = await request.json();
    const { agentId, note } = body;

    if (!agentId) {
      // Unassign agent (delete existing AgentAssignment if any)
      await prisma.agentAssignment.deleteMany({
        where: { conversationId },
      });
      return NextResponse.json({
        success: true,
        message: "Conversation unassigned",
      });
    }

    // Verify agent/admin exists and belongs to client
    const agent = await prisma.user.findFirst({
      where: {
        id: agentId,
        clientId: client.id,
        role: { in: ["AGENT", "CLIENT_ADMIN"] },
      },
    });

    if (!agent) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    // Upsert AgentAssignment
    const assignment = await prisma.agentAssignment.upsert({
      where: { conversationId },
      update: {
        agentId,
        note: note || null,
      },
      create: {
        conversationId,
        agentId,
        note: note || null,
      },
      include: {
        agent: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({ success: true, assignment });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
