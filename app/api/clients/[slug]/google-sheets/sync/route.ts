import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkLeadQuota } from "@/lib/quotas";
import { LeadStatus, ConversationStatus } from "@prisma/client";
import Papa from "papaparse";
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

    if (!client.sheetsEnabled) {
      return NextResponse.json(
        { error: "Google Sheets integration is disabled for your plan" },
        { status: 403 },
      );
    }

    // Get the sheet sync configuration
    const syncConfig = await prisma.googleSheetSync.findFirst({
      where: { clientId: client.id, isActive: true },
    });

    if (!syncConfig) {
      return NextResponse.json(
        {
          error:
            "No active Google Sheet configuration found. Configure mapping first.",
        },
        { status: 400 },
      );
    }

    const { sheetId, sheetName = "Sheet1", columnMapping } = syncConfig;
    interface SheetMapping {
      name?: string | number;
      phone?: string | number;
      email?: string | number | null;
      notes?: string | number | null;
    }
    const mapping = columnMapping as unknown as SheetMapping; // format: { name: 0, phone: 1, email: 2, notes: 3 }

    // Fetch sheet as CSV using Google Visualization API (GViz) export URL.
    // Sheet must be shared as "Anyone with link can view".
    const sheetCsvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;

    const res = await fetch(sheetCsvUrl);
    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            'Failed to fetch Google Sheet. Verify Sheet ID and ensure it is shared as "Anyone with link can view".',
        },
        { status: 400 },
      );
    }

    const csvText = await res.text();

    // Parse CSV
    const parsed = Papa.parse(csvText, {
      header: false,
      skipEmptyLines: true,
    });

    const rows = parsed.data as string[][];
    if (rows.length <= 1) {
      return NextResponse.json({
        success: true,
        message: "Google Sheet is empty (only header row or empty).",
      });
    }

    // Omit header row (row 0)
    const dataRows = rows.slice(1);

    // Filter valid rows and map them
    const mappedLeads = dataRows
      .map((row: string[]) => {
        const nameCol = Number(mapping.name);
        const phoneCol = Number(mapping.phone);
        const emailCol =
          mapping.email !== undefined && mapping.email !== ""
            ? Number(mapping.email)
            : null;
        const notesCol =
          mapping.notes !== undefined && mapping.notes !== ""
            ? Number(mapping.notes)
            : null;

        const name = row[nameCol] ? row[nameCol].toString().trim() : "";
        const phone = row[phoneCol] ? row[phoneCol].toString().trim() : "";
        const email =
          emailCol !== null && row[emailCol]
            ? row[emailCol].toString().trim()
            : null;
        const notes =
          notesCol !== null && row[notesCol]
            ? row[notesCol].toString().trim()
            : null;

        return { name, phone, email, notes };
      })
      .filter((lead) => lead.phone); // Must have a phone number

    if (mappedLeads.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No rows contained a valid phone number.",
      });
    }

    // 1. Quota Validation
    try {
      await checkLeadQuota(client.id, mappedLeads.length);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unknown error";
      return NextResponse.json({ error: message }, { status: 429 });
    }

    // 2. Perform bulk ingestion via transaction
    const { jobsToQueue, syncSummary } = await prisma.$transaction(
      async (tx) => {
        let imported = 0;
        let skipped = 0;
        const jobs: Array<{ phone: string; body: string; messageId: string }> =
          [];

        for (const row of mappedLeads) {
          // Normalize phone using client country code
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
              source: "Google Sheet Sync",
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

          // Create initial greeting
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

        // Update sync log
        await tx.googleSheetSync.update({
          where: { id: syncConfig.id },
          data: {
            lastSyncedAt: new Date(),
            lastSyncCount: imported,
          },
        });

        return { jobsToQueue: jobs, syncSummary: { imported, skipped } };
      },
    );

    // Queue WhatsApp send jobs outside the transaction for reliability
    const { queueOutboundMessage } = await import("@/lib/queues/workers");
    for (const job of jobsToQueue) {
      await queueOutboundMessage(client.id, job.phone, job.body, job.messageId);
    }

    return NextResponse.json({
      success: true,
      summary: syncSummary,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
