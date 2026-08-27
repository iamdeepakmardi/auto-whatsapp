import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkLeadQuota } from "@/lib/quotas";
import { LeadStatus, ConversationStatus } from "@prisma/client";
import { verifySession } from "@/lib/auth";
import { normalizePhoneNumber } from "@/lib/phone";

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

    if (!client.csvImportEnabled && !client.sheetsEnabled) {
      return NextResponse.json(
        { error: "Lead import features are disabled for your account" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const { leads } = body; // Array of { name, phone, email, notes, source }

    if (!leads || !Array.isArray(leads) || leads.length === 0) {
      return NextResponse.json(
        { error: "No leads provided for import" },
        { status: 400 },
      );
    }

    try {
      await checkLeadQuota(client.id, leads.length);
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e));
      return NextResponse.json({ error: err.message }, { status: 429 });
    }

    // 2. Perform bulk ingestion via transactional loop
    const { jobsToQueue, importSummary } = await prisma.$transaction(
      async (tx) => {
        let imported = 0;
        let skipped = 0;
        const jobs: Array<{ phone: string; body: string; messageId: string }> =
          [];

        for (const row of leads) {
          if (!row.phone) {
            skipped++;
            continue;
          }

          // Normalize phone to E.164
          const normalizedPhone = normalizePhoneNumber(row.phone);
          if (normalizedPhone.length < 8) {
            skipped++;
            continue;
          }

          // Check duplicate
          const existing = await tx.lead.findUnique({
            where: {
              clientId_phone: {
                clientId: client.id,
                phone: normalizedPhone,
              },
            },
          });

          if (existing) {
            skipped++;
            continue;
          }

          // Create lead
          const lead = await tx.lead.create({
            data: {
              clientId: client.id,
              name: row.name || "New Lead",
              phone: normalizedPhone,
              email: row.email || null,
              notes: row.notes || null,
              source: row.source || "CSV Import",
              status: LeadStatus.NEW,
            },
          });

          // Create conversation
          const conversation = await tx.conversation.create({
            data: {
              clientId: client.id,
              leadId: lead.id,
              status: ConversationStatus.OPEN,
              lastMessageAt: new Date(),
            },
          });

          // Add auto greeting
          const greeting = client.agentName
            ? `Hi ${row.name || "there"}! Thanks for your interest in ${client.name}. This is ${client.agentName}. How can I help you today?`
            : `Hi ${row.name || "there"}! Thanks for your interest. How can I help you today?`;

          const message = await tx.message.create({
            data: {
              conversationId: conversation.id,
              direction: "OUT",
              sender: "SYSTEM",
              body: greeting,
            },
          });

          jobs.push({
            phone: normalizedPhone,
            body: greeting,
            messageId: message.id,
          });

          imported++;
        }

        return { jobsToQueue: jobs, importSummary: { imported, skipped } };
      },
    );

    // Queue WhatsApp send jobs outside the transaction for reliability
    const { queueOutboundMessage } = await import("@/lib/queues/workers");
    for (const job of jobsToQueue) {
      await queueOutboundMessage(client.id, job.phone, job.body, job.messageId);
    }

    return NextResponse.json({
      success: true,
      summary: importSummary,
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
