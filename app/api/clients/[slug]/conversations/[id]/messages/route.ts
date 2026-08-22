// app/api/clients/[slug]/conversations/[id]/messages/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  MessageDirection,
  MessageSender,
  ConversationStatus,
} from "@prisma/client";
import { verifySession } from "@/lib/auth";

// GET: Fetch message history for conversation
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  try {
    const { slug, id } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const client = await prisma.client.findUnique({
      where: { slug },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const messages = await prisma.message.findMany({
      where: {
        conversationId: id,
        conversation: { clientId: client.id },
      },
      orderBy: { timestamp: "asc" },
    });

    return NextResponse.json({ messages });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST: Agent manually sends a message (turns status to HUMAN automatically)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  try {
    const { slug, id } = await params;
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
        id,
        clientId: client.id,
      },
      include: { lead: true },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 },
      );
    }

    const body = await request.json();
    const { bodyText: bodyTextField, body: bodyField, mediaUrl, mediaType } = body;
    const bodyText = bodyTextField || bodyField;

    if (!bodyText && !mediaUrl) {
      return NextResponse.json(
        { error: "Message body or media attachment is required" },
        { status: 400 },
      );
    }

    const defaultBodyForMedia =
      mediaType === "image"
        ? "📷 [Image]"
        : mediaType === "video"
          ? "🎥 [Video]"
          : mediaType === "document"
            ? "📄 [Document]"
            : "";

    // Write message and update conversation status to HUMAN takeover atomically
    const result = await prisma.$transaction(async (tx) => {
      const message = await tx.message.create({
        data: {
          conversationId: conversation.id,
          direction: MessageDirection.OUT,
          sender: MessageSender.AGENT,
          body: bodyText || defaultBodyForMedia,
          mediaUrl: mediaUrl || null,
          mediaType: mediaType || null,
        },
      });

      await tx.conversation.update({
        where: { id: conversation.id },
        data: {
          status: ConversationStatus.HUMAN, // Auto human takeover
          lastMessageAt: new Date(),
        },
      });

      return message;
    });

    // Enqueue outbound send job to WhatsApp
    const { queueOutboundMessage } = await import("@/lib/queues/workers");
    await queueOutboundMessage(
      client.id,
      conversation.lead.phone,
      result.body,
      result.id,
      mediaUrl || null,
      mediaType || null,
    );

    return NextResponse.json(
      { success: true, message: result },
      { status: 201 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
