import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ConversationStatus } from "@prisma/client";
import { verifySession } from "@/lib/auth";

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

    const body = await request.json();
    const { status } = body; // OPEN, HUMAN, CLOSED

    if (!status || !Object.values(ConversationStatus).includes(status)) {
      return NextResponse.json(
        { error: "Invalid conversation status value" },
        { status: 400 },
      );
    }

    const updated = await prisma.conversation.update({
      where: {
        id,
        clientId: client.id,
      },
      data: {
        status: status as ConversationStatus,
      },
    });

    return NextResponse.json({ success: true, conversation: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
