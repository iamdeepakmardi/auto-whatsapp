// app/api/clients/[slug]/tickets/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TicketStatus } from "@prisma/client";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const client = await prisma.client.findUnique({
      where: { slug },
      select: { id: true, name: true, primaryColor: true },
    });

    if (!client) {
      return NextResponse.json({ error: "Client workspace not found" }, { status: 404 });
    }

    const ticket = await prisma.supportTicket.findFirst({
      where: {
        id,
        clientId: client.id,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            avatarUrl: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        messages: {
          where: {
            isInternalNote: false, // Security: Strictly hide internal staff notes from clients
          },
          orderBy: { createdAt: "asc" },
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
        },
      },
    });

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    return NextResponse.json({ ticket });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const client = await prisma.client.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!client) {
      return NextResponse.json({ error: "Client workspace not found" }, { status: 404 });
    }

    const body = await request.json();
    const { status } = body;

    // Clients can only mark tickets as RESOLVED, CLOSED, or OPEN (reopen)
    if (!status || !["RESOLVED", "CLOSED", "OPEN"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status update. Clients can only set RESOLVED, CLOSED, or OPEN." },
        { status: 400 }
      );
    }

    const ticket = await prisma.supportTicket.findFirst({
      where: { id, clientId: client.id },
    });

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {
      status: status as TicketStatus,
    };

    if (status === "RESOLVED") {
      updateData.resolvedAt = new Date();
    } else if (status === "CLOSED") {
      updateData.closedAt = new Date();
    } else if (status === "OPEN") {
      updateData.resolvedAt = null;
      updateData.closedAt = null;
    }

    const updated = await prisma.supportTicket.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ ticket: updated });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
