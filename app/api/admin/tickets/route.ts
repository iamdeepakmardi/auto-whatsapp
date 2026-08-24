// app/api/admin/tickets/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySuperAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TicketStatus, TicketPriority, TicketCategory, TicketSenderType, Prisma } from "@prisma/client";
import { edgeCache, cachedJsonResponse } from "@/lib/cache";

export async function GET(request: NextRequest) {
  const { errorResponse } = await verifySuperAdminSession(request);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const clientId = searchParams.get("clientId") || "ALL";
    const status = searchParams.get("status") || "ALL";
    const priority = searchParams.get("priority") || "ALL";
    const category = searchParams.get("category") || "ALL";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 25));

    const cacheKey = `admin:tickets:${request.nextUrl.search}`;
    const result = await edgeCache.getOrSet(
      cacheKey,
      async () => {
        const where: Prisma.SupportTicketWhereInput = {};

        if (clientId !== "ALL") {
          where.clientId = clientId;
        }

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
            { client: { name: { contains: q, mode: "insensitive" } } },
            { client: { slug: { contains: q, mode: "insensitive" } } },
            { createdBy: { name: { contains: q, mode: "insensitive" } } },
            { createdBy: { email: { contains: q, mode: "insensitive" } } },
          ];
        }

        const [tickets, total, metrics] = await Promise.all([
          prisma.supportTicket.findMany({
            where,
            include: {
              client: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  primaryColor: true,
                },
              },
              createdBy: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  role: true,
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
            },
            orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
            skip: (page - 1) * limit,
            take: limit,
          }),
          prisma.supportTicket.count({ where }),
          prisma.supportTicket.groupBy({
            by: ["status"],
            _count: {
              status: true,
            },
          }),
        ]);

        const statusCounts: Record<string, number> = {
          OPEN: 0,
          IN_PROGRESS: 0,
          WAITING_ON_CLIENT: 0,
          RESOLVED: 0,
          CLOSED: 0,
        };

        metrics.forEach((m) => {
          statusCounts[m.status] = m._count.status;
        });

        const urgentCount = await prisma.supportTicket.count({
          where: {
            priority: "URGENT",
            status: { in: ["OPEN", "IN_PROGRESS", "WAITING_ON_CLIENT"] },
          },
        });

        return {
          tickets,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
          metrics: {
            ...statusCounts,
            urgentCount,
          },
        };
      },
      { ttl: 15, tags: ["admin", "tickets"] },
    );

    return cachedJsonResponse(result, {
      maxAge: 5,
      sMaxAge: 15,
      staleWhileRevalidate: 30,
      isPublic: false,
      tags: ["admin:tickets"],
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("Failed to fetch admin tickets:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { errorResponse, session } = await verifySuperAdminSession(request);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const {
      clientId,
      subject,
      description,
      priority = "MEDIUM",
      category = "TECHNICAL",
      initialMessage,
    } = body;

    if (!clientId || !subject || !description) {
      return NextResponse.json(
        { error: "clientId, subject, and description are required" },
        { status: 400 }
      );
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        clientId,
        createdById: session!.user.id,
        subject: subject.trim(),
        description: description.trim(),
        priority: priority as TicketPriority,
        category: category as TicketCategory,
        status: "OPEN",
        ...(initialMessage
          ? {
              messages: {
                create: {
                  senderId: session!.user.id,
                  senderType: TicketSenderType.ADMIN,
                  message: initialMessage.trim(),
                  isInternalNote: false,
                },
              },
            }
          : {}),
      },
      include: {
        client: true,
        createdBy: true,
      },
    });

    edgeCache.invalidatePattern("admin:tickets:*");

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
