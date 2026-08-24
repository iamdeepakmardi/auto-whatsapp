// app/api/clients/[slug]/tickets/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TicketStatus, TicketPriority, TicketCategory, TicketSenderType, Prisma } from "@prisma/client";
import { edgeCache, cachedJsonResponse } from "@/lib/cache";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const cacheKey = `tickets:${slug}:${request.nextUrl.search}`;
    const result = await edgeCache.getOrSet(
      cacheKey,
      async () => {
        const client = await prisma.client.findUnique({
          where: { slug },
          select: { id: true, name: true },
        });

        if (!client) {
          return null;
        }

        const { searchParams } = new URL(request.url);
        const search = searchParams.get("search") || "";
        const status = searchParams.get("status") || "ALL";
        const priority = searchParams.get("priority") || "ALL";
        const category = searchParams.get("category") || "ALL";
        const page = Math.max(1, Number(searchParams.get("page")) || 1);
        const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 25));

        const where: Prisma.SupportTicketWhereInput = {
          clientId: client.id,
        };

        if (status !== "ALL") {
          where.status = status as TicketStatus;
        }

        if (priority !== "ALL") {
          where.priority = priority as TicketPriority;
        }

        if (category !== "ALL") {
          where.category = category as TicketCategory;
        }

        if (search.trim()) {
          const q = search.trim();
          const numMatch = Number(q.replace("#", ""));
          const isNum = !isNaN(numMatch) && numMatch > 0;

          where.OR = [
            ...(isNum ? [{ ticketNumber: numMatch }] : []),
            { subject: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
          ];
        }

        const [tickets, total, metrics] = await Promise.all([
          prisma.supportTicket.findMany({
            where,
            include: {
              createdBy: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
              assignedTo: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
              _count: {
                select: {
                  messages: true,
                },
              },
              messages: {
                orderBy: { createdAt: "desc" },
                take: 1,
                select: {
                  id: true,
                  message: true,
                  createdAt: true,
                  senderType: true,
                  isInternalNote: true,
                },
              },
            },
            orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
            skip: (page - 1) * limit,
            take: limit,
          }),
          prisma.supportTicket.count({ where }),
          prisma.supportTicket.groupBy({
            by: ["status"],
            where: { clientId: client.id },
            _count: { _all: true },
          }),
        ]);

        const statusCounts: Record<string, number> = {
          TOTAL: 0,
          OPEN: 0,
          IN_PROGRESS: 0,
          WAITING_ON_CLIENT: 0,
          RESOLVED: 0,
          CLOSED: 0,
        };

        let totalAll = 0;
        metrics.forEach((m) => {
          statusCounts[m.status] = m._count._all;
          totalAll += m._count._all;
        });
        statusCounts.TOTAL = totalAll;

        return {
          tickets,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
          metrics: statusCounts,
        };
      },
      { ttl: 20, tags: [`client:${slug}`, "tickets"] },
    );

    if (!result) {
      return NextResponse.json({ error: "Client workspace not found" }, { status: 404 });
    }

    return cachedJsonResponse(result, {
      maxAge: 5,
      sMaxAge: 20,
      staleWhileRevalidate: 40,
      isPublic: false,
      tags: [`tickets:${slug}`],
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("Failed to fetch client tickets:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { errorResponse, session } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const client = await prisma.client.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!client) {
      return NextResponse.json({ error: "Client workspace not found" }, { status: 404 });
    }

    const body = await request.json();
    const {
      subject,
      description,
      priority = "MEDIUM",
      category = "TECHNICAL",
      attachments = [],
    } = body;

    if (!subject || !subject.trim() || !description || !description.trim()) {
      return NextResponse.json(
        { error: "Subject and description are required" },
        { status: 400 }
      );
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        clientId: client.id,
        createdById: session!.user.id,
        subject: subject.trim(),
        description: description.trim(),
        priority: priority as TicketPriority,
        category: category as TicketCategory,
        status: "OPEN",
        ...(Array.isArray(attachments) && attachments.length > 0
          ? {
              messages: {
                create: {
                  senderId: session!.user.id,
                  senderType: TicketSenderType.CLIENT,
                  message: "Initial ticket attachments",
                  isInternalNote: false,
                  attachments,
                },
              },
            }
          : {}),
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // Invalidate tickets caches
    edgeCache.invalidatePattern(`tickets:${slug}:*`);
    edgeCache.invalidatePattern("admin:tickets:*");

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
