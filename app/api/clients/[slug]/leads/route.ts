// app/api/clients/[slug]/leads/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkLeadQuota } from "@/lib/quotas";
import { LeadStatus, ConversationStatus, Prisma } from "@prisma/client";
import { verifySession } from "@/lib/auth";
import { normalizePhoneNumber } from "@/lib/phone";

// GET: Fetch paginated leads for client
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 25;
    const status = searchParams.get("status") || "ALL";
    const query = searchParams.get("query") || "";

    const client = await prisma.client.findUnique({
      where: { slug },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    // Build query conditions
    const whereCondition: Prisma.LeadWhereInput = {
      clientId: client.id,
    };

    if (status !== "ALL") {
      whereCondition.status = status as LeadStatus;
    }

    if (query) {
      whereCondition.OR = [
        { name: { contains: query, mode: "insensitive" } },
        { phone: { contains: query, mode: "insensitive" } },
        { email: { contains: query, mode: "insensitive" } },
      ];
    }

    const [leads, total] = await prisma.$transaction([
      prisma.lead.findMany({
        where: whereCondition,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.lead.count({ where: whereCondition }),
    ]);

    return NextResponse.json({
      leads,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST: Add manual lead
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const client = await prisma.client.findUnique({
      where: { slug },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    // Quota validation
    try {
      await checkLeadQuota(client.id);
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e));
      return NextResponse.json({ error: err.message }, { status: 429 });
    }

    const body = await request.json();
    const { name, phone, email, notes, source = "Manual" } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { error: "Name and phone number are required" },
        { status: 400 },
      );
    }

    // Normalize phone to E.164
    const normalizedPhone = normalizePhoneNumber(phone);
    if (normalizedPhone.length < 8) {
      return NextResponse.json(
        { error: "Invalid phone number format" },
        { status: 400 },
      );
    }

    // Check if phone already exists for this client
    const existing = await prisma.lead.findUnique({
      where: {
        clientId_phone: {
          clientId: client.id,
          phone: normalizedPhone,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "A lead with this phone number already exists" },
        { status: 400 },
      );
    }

    // Create lead, conversation and initial message in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const lead = await tx.lead.create({
        data: {
          clientId: client.id,
          name,
          phone: normalizedPhone,
          email: email || null,
          notes: notes || null,
          source,
          status: LeadStatus.NEW,
        },
      });

      const conversation = await tx.conversation.create({
        data: {
          clientId: client.id,
          leadId: lead.id,
          status: ConversationStatus.OPEN,
          lastMessageAt: new Date(),
        },
      });

      // Save initial system notification / auto greeting template
      const greeting = client.agentName
        ? `Hi ${name}! Thanks for your interest in ${client.name}. This is ${client.agentName}. How can I help you today?`
        : `Hi ${name}! Thanks for your interest. How can I help you today?`;

      const message = await tx.message.create({
        data: {
          conversationId: conversation.id,
          direction: "OUT",
          sender: "SYSTEM",
          body: greeting,
        },
      });

      return { lead, conversation, message };
    });

    // Enqueue pg-boss job to send the WhatsApp greeting message
    const { queueOutboundMessage } = await import("@/lib/queues/workers");
    await queueOutboundMessage(
      client.id,
      normalizedPhone,
      result.message.body,
      result.message.id,
    );

    return NextResponse.json(
      { success: true, lead: result.lead },
      { status: 201 },
    );
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
