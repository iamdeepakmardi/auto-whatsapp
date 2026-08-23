// app/api/admin/tickets/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySuperAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TicketStatus, TicketPriority, TicketCategory } from "@prisma/client";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await verifySuperAdminSession(request);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;

    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            slug: true,
            primaryColor: true,
            plan: true,
            isActive: true,
            expiresAt: true,
          },
        },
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
            email: true,
            avatarUrl: true,
          },
        },
        messages: {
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
  { params }: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await verifySuperAdminSession(request);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();
    const { status, priority, category, assignedToId } = body;

    const updateData: Record<string, unknown> = {};

    if (status) {
      updateData.status = status as TicketStatus;
      if (status === "RESOLVED") {
        updateData.resolvedAt = new Date();
      } else if (status === "CLOSED") {
        updateData.closedAt = new Date();
      } else if (status === "OPEN" || status === "IN_PROGRESS") {
        updateData.resolvedAt = null;
        updateData.closedAt = null;
      }
    }

    if (priority) {
      updateData.priority = priority as TicketPriority;
    }

    if (category) {
      updateData.category = category as TicketCategory;
    }

    if (assignedToId !== undefined) {
      updateData.assignedToId = assignedToId || null;
    }

    const ticket = await prisma.supportTicket.update({
      where: { id },
      data: updateData,
      include: {
        client: true,
        createdBy: true,
        assignedTo: true,
      },
    });

    return NextResponse.json({ ticket });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await verifySuperAdminSession(request);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    await prisma.supportTicket.delete({
      where: { id },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
