// app/api/clients/[slug]/tickets/[id]/messages/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TicketSenderType, TicketStatus } from "@prisma/client";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const { errorResponse, session } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const client = await prisma.client.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!client) {
      return NextResponse.json({ error: "Client workspace not found" }, { status: 404 });
    }

    const ticket = await prisma.supportTicket.findFirst({
      where: { id, clientId: client.id },
    });

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    const body = await request.json();
    const { message, attachments = [] } = body;

    if (!message || !message.trim()) {
      return NextResponse.json(
        { error: "Message content is required" },
        { status: 400 }
      );
    }

    // Auto-transition status back to OPEN / IN_PROGRESS if waiting on client or resolved
    let nextStatus: TicketStatus = ticket.status;
    if (ticket.status === "WAITING_ON_CLIENT" || ticket.status === "RESOLVED" || ticket.status === "CLOSED") {
      nextStatus = "OPEN";
    }

    const [createdMessage, updatedTicket] = await prisma.$transaction([
      prisma.ticketMessage.create({
        data: {
          ticketId: id,
          senderId: session!.user.id,
          senderType: TicketSenderType.CLIENT,
          message: message.trim(),
          isInternalNote: false,
          attachments: Array.isArray(attachments) ? attachments : [],
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              avatarUrl: true,
            },
          },
        },
      }),
      prisma.supportTicket.update({
        where: { id },
        data: {
          status: nextStatus,
          lastRepliedAt: new Date(),
          resolvedAt: nextStatus === "OPEN" ? null : ticket.resolvedAt,
          closedAt: nextStatus === "OPEN" ? null : ticket.closedAt,
        },
      }),
    ]);

    return NextResponse.json(
      { message: createdMessage, ticket: updatedTicket },
      { status: 201 }
    );
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
