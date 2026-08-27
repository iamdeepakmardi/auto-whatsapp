// app/api/clients/[slug]/campaigns/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifySession } from "@/lib/auth";
import { MessageDirection, MessageSender } from "@prisma/client";
import { edgeCache, cachedJsonResponse } from "@/lib/cache";

/**
 * GET /api/clients/[slug]/campaigns
 * List all campaigns for this client.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const cacheKey = `campaigns:${slug}`;
    const campaigns = await edgeCache.getOrSet(
      cacheKey,
      async () => {
        const client = await prisma.client.findUnique({ where: { slug } });
        if (!client) {
          return null;
        }

        return prisma.campaign.findMany({
          where: { clientId: client.id },
          orderBy: { createdAt: "desc" },
          take: 50,
        });
      },
      { ttl: 30, tags: [`client:${slug}`, "campaigns"] },
    );

    if (campaigns === null) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    return cachedJsonResponse(
      { campaigns },
      {
        maxAge: 10,
        sMaxAge: 30,
        staleWhileRevalidate: 60,
        isPublic: false,
        tags: [`campaigns:${slug}`],
      },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/clients/[slug]/campaigns
 * Send a message blast to all leads matching a status filter.
 *
 * Body: { name: string, targetStatus?: string, message: string }
 */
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
      include: { whatsAppConfig: true },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    if (!client.whatsappEnabled || !client.whatsAppConfig) {
      return NextResponse.json(
        { error: "WhatsApp is not configured or enabled for this workspace." },
        { status: 400 },
      );
    }

    const body = await request.json();
    const { name, targetStatus, message } = body as {
      name: string;
      targetStatus?: string;
      message: string;
    };

    if (!name?.trim() || !message?.trim()) {
      return NextResponse.json(
        { error: "name and message are required" },
        { status: 400 },
      );
    }

    if (message.length > 4096) {
      return NextResponse.json(
        { error: "Message must be under 4096 characters" },
        { status: 400 },
      );
    }

    // Fetch target leads — those who have an active conversation (within 24h window)
    // or all leads matching the status filter if provided
    const validStatuses = ["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "LOST"];
    const statusFilter =
      targetStatus && validStatuses.includes(targetStatus) ? targetStatus : undefined;

    const leads = await prisma.lead.findMany({
      where: {
        clientId: client.id,
        ...(statusFilter && { status: statusFilter as never }),
      },
      include: {
        conversation: {
          select: { id: true, lastMessageAt: true },
        },
      },
      take: 500, // Safety cap — large campaigns should use batch processing
    });

    if (leads.length === 0) {
      return NextResponse.json(
        { error: "No leads found matching the selected filter." },
        { status: 400 },
      );
    }

    // Create Campaign record
    const campaign = await prisma.campaign.create({
      data: {
        clientId: client.id,
        name: name.trim(),
        targetStatus: statusFilter || "ALL",
        message: message.trim(),
        sentCount: 0,
        status: "COMPLETED",
      },
    });

    const { queueOutboundMessage } = await import("@/lib/queues/workers");

    let sentCount = 0;
    let failedCount = 0;

    // Process leads in concurrent chunks of 20 to avoid execution timeouts on large lists
    const chunkSize = 20;
    for (let i = 0; i < leads.length; i += chunkSize) {
      const chunk = leads.slice(i, i + chunkSize);
      await Promise.all(
        chunk.map(async (lead) => {
          try {
            let conversation = lead.conversation;
            if (!conversation) {
              conversation = await prisma.conversation.create({
                data: {
                  clientId: client.id,
                  leadId: lead.id,
                },
              });
            }

            const msg = await prisma.message.create({
              data: {
                conversationId: conversation.id,
                direction: MessageDirection.OUT,
                sender: MessageSender.SYSTEM,
                body: message.trim(),
              },
            });

            await queueOutboundMessage(
              client.id,
              lead.phone,
              message.trim(),
              msg.id,
            );

            sentCount++;
          } catch (leadErr) {
            console.error(`[Campaign] Failed to queue message for lead ${lead.id}:`, leadErr);
            failedCount++;
          }
        }),
      );
    }

    // Update campaign with final send counts
    await prisma.campaign.update({
      where: { id: campaign.id },
      data: {
        sentCount,
        failedCount,
        status: failedCount > sentCount ? "FAILED" : "COMPLETED",
      },
    });

    console.log(
      `[Campaign] "${name}" dispatched. Sent: ${sentCount}, Failed: ${failedCount}`,
    );

    // Invalidate campaigns and analytics caches
    edgeCache.delete(`campaigns:${slug}`);
    edgeCache.delete(`analytics:${slug}`);

    return NextResponse.json({
      success: true,
      campaignId: campaign.id,
      sentCount,
      failedCount,
      totalLeads: leads.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
