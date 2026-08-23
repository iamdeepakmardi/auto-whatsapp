// app/api/admin/tickets/[id]/messages/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySuperAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TicketSenderType, TicketStatus } from "@prisma/client";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { errorResponse, session } = await verifySuperAdminSession(request);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();
    const {
      message,
      isInternalNote = false,
      attachments = [],
      newStatus,
    } = body;

    if (!message || !message.trim()) {
      return NextResponse.json(
        { error: "Message content is required" },
        { status: 400 }
      );
    }

    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
    });

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    // Determine status transition if specified or default
    let statusToSet = ticket.status;
    if (newStatus) {
      statusToSet = newStatus as TicketStatus;
    } else if (!isInternalNote && (ticket.status === "OPEN" || ticket.status === "IN_PROGRESS")) {
      // Default transition when admin replies publicly
      statusToSet = "WAITING_ON_CLIENT";
    }

    const resolvedAt = statusToSet === "RESOLVED" ? new Date() : (statusToSet === "OPEN" || statusToSet === "IN_PROGRESS" ? null : ticket.resolvedAt);
    const closedAt = statusToSet === "CLOSED" ? new Date() : (statusToSet === "OPEN" || statusToSet === "IN_PROGRESS" ? null : ticket.closedAt);

    const [createdMessage, updatedTicket] = await prisma.$transaction([
      prisma.ticketMessage.create({
        data: {
          ticketId: id,
          senderId: session!.user.id,
          senderType: TicketSenderType.ADMIN,
          message: message.trim(),
          isInternalNote: Boolean(isInternalNote),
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
          status: statusToSet,
          lastRepliedAt: !isInternalNote ? new Date() : ticket.lastRepliedAt,
          resolvedAt,
          closedAt,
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
