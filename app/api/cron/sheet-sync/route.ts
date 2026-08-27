// app/api/cron/sheet-sync/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkLeadQuota } from "@/lib/quotas";
import { LeadStatus, ConversationStatus } from "@prisma/client";
import Papa from "papaparse";
import { normalizePhoneNumber } from "@/lib/phone";

/**
 * GET/POST: Automated background cron worker to sync Google Sheets across all active clients.
 * Can be triggered by external cron services or internal scheduler.
 */
export async function GET(request: NextRequest) {
  return handleSync(request);
}

export async function POST(request: NextRequest) {
  return handleSync(request);
}

async function handleSync(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      console.warn(
        "⚠️ Unauthorized attempt to trigger Google Sheet Sync cron.",
      );
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("🚀 Starting automated Google Sheet Sync cron job...");

    // 1. Fetch all active Google Sheet configs for active clients
    const syncConfigs = await prisma.googleSheetSync.findMany({
      where: {
        isActive: true,
        client: {
          isActive: true,
          sheetsEnabled: true,
        },
      },
      include: {
        client: true,
      },
    });

    console.log(
      `📊 Found ${syncConfigs.length} active Google Sheet sync configs.`,
    );

    const results: Array<{
      clientId: string;
      clientName: string;
      imported: number;
      skipped: number;
      error?: string;
    }> = [];

    const { queueOutboundMessage } = await import("@/lib/queues/workers");

    for (const syncConfig of syncConfigs) {
      const client = syncConfig.client;
      const { sheetId, sheetName = "Sheet1", columnMapping } = syncConfig;

      interface SheetMapping {
        name?: string | number;
        phone?: string | number;
        email?: string | number | null;
        notes?: string | number | null;
      }
      const mapping = columnMapping as unknown as SheetMapping;

      try {
        const sheetCsvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
        const res = await fetch(sheetCsvUrl);

        if (!res.ok) {
          throw new Error(`Failed to fetch Google Sheet: status ${res.status}`);
        }

        const csvText = await res.text();
        const parsed = Papa.parse(csvText, {
          header: false,
          skipEmptyLines: true,
        });

        const rows = parsed.data as string[][];
        if (rows.length <= 1) {
          results.push({
            clientId: client.id,
            clientName: client.name,
            imported: 0,
            skipped: 0,
          });
          continue;
        }

        const dataRows = rows.slice(1);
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
          .filter((lead) => lead.phone);

        if (mappedLeads.length === 0) {
          results.push({
            clientId: client.id,
            clientName: client.name,
            imported: 0,
            skipped: 0,
          });
          continue;
        }

        // Validate quotas
        try {
          await checkLeadQuota(client.id, mappedLeads.length);
        } catch {
          results.push({
            clientId: client.id,
            clientName: client.name,
            imported: 0,
            skipped: mappedLeads.length,
            error: "Quota exceeded",
          });
          continue;
        }

        // Ingest new leads
        const { jobsToQueue, syncSummary } = await prisma.$transaction(
          async (tx) => {
            let imported = 0;
            let skipped = 0;
            const jobs: Array<{
              phone: string;
              body: string;
              messageId: string;
            }> = [];

            for (const row of mappedLeads) {
              const normalizedPhone = normalizePhoneNumber(row.phone);
              if (normalizedPhone.length < 8) {
                skipped++;
                continue;
              }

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

              const lead = await tx.lead.create({
                data: {
                  clientId: client.id,
                  name: row.name || "New Lead",
                  phone: normalizedPhone,
                  email: row.email || null,
                  notes: row.notes || null,
                  source: "Google Sheet Auto-Sync",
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

        // Queue WhatsApp greetings outside transaction
        for (const job of jobsToQueue) {
          await queueOutboundMessage(
            client.id,
            job.phone,
            job.body,
            job.messageId,
          );
        }

        results.push({
          clientId: client.id,
          clientName: client.name,
          imported: syncSummary.imported,
          skipped: syncSummary.skipped,
        });
      } catch (clientErr) {
        const err =
          clientErr instanceof Error ? clientErr.message : String(clientErr);
        console.error(`❌ Error syncing sheet for client ${client.name}:`, err);
        results.push({
          clientId: client.id,
          clientName: client.name,
          imported: 0,
          skipped: 0,
          error: err,
        });
      }
    }

    console.log("✅ Google Sheet auto-sync cron finished.", results);
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      results,
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("❌ Google Sheet Sync Cron Handler Failed:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
