// app/api/clients/[slug]/analytics/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ConversationStatus, LeadStatus } from "@prisma/client";
import { verifySession } from "@/lib/auth";
import { edgeCache, cachedJsonResponse } from "@/lib/cache";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const forceRefresh = request.nextUrl.searchParams.get("refresh") === "true";
    const cacheKey = `analytics:${slug}`;

    if (forceRefresh) {
      edgeCache.delete(cacheKey);
    }

    const data = await edgeCache.getOrSet(
      cacheKey,
      async () => {
        const client = await prisma.client.findUnique({
          where: { slug },
        });

        if (!client) {
          return null;
        }

        const clientId = client.id;
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        // 7-day window for trend data
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
        sevenDaysAgo.setHours(0, 0, 0, 0);

    // Run all queries in parallel
    const [
      totalLeads,
      newLeadsToday,
      openConversations,
      humanConversations,
      closedConversations,
      recentConversations,
      aiOutCount,
      agentOutCount,
      inCount,
    ] = await prisma.$transaction([
      // Total leads
      prisma.lead.count({ where: { clientId } }),
      // New leads today
      prisma.lead.count({
        where: { clientId, createdAt: { gte: todayStart } },
      }),
      // Conversations in OPEN mode
      prisma.conversation.count({
        where: { clientId, status: ConversationStatus.OPEN },
      }),
      // Conversations in HUMAN mode
      prisma.conversation.count({
        where: { clientId, status: ConversationStatus.HUMAN },
      }),
      // Conversations in CLOSED mode
      prisma.conversation.count({
        where: { clientId, status: ConversationStatus.CLOSED },
      }),
      // 5 most recent conversations
      prisma.conversation.findMany({
        where: { clientId },
        take: 5,
        orderBy: { lastMessageAt: "desc" },
        include: {
          lead: { select: { name: true, phone: true, status: true } },
          messages: { orderBy: { timestamp: "desc" }, take: 1 },
        },
      }),
      // AI message count (last 7 days)
      prisma.message.count({
        where: {
          conversation: { clientId },
          sender: "AI",
          direction: "OUT",
          timestamp: { gte: sevenDaysAgo },
        },
      }),
      // Agent message count (last 7 days)
      prisma.message.count({
        where: {
          conversation: { clientId },
          sender: "AGENT",
          direction: "OUT",
          timestamp: { gte: sevenDaysAgo },
        },
      }),
      // All-time incoming message count for response rate
      prisma.message.count({
        where: { conversation: { clientId }, direction: "IN" },
      }),
    ]);

    // Lead status funnel counts
    const leadsByStatus = await prisma.$queryRaw<Array<{ status: LeadStatus; count: bigint }>>`
      SELECT status, COUNT(*) AS count
      FROM leads
      WHERE "clientId" = ${clientId}
      GROUP BY status
    `;

    // 7-day lead trend (raw SQL — GROUP BY DATE)
    const leadsTrend7d = await prisma.$queryRaw<Array<{ day: Date; count: bigint }>>`
      SELECT DATE("createdAt" AT TIME ZONE 'UTC') AS day, COUNT(*) AS count
      FROM leads
      WHERE "clientId" = ${clientId}
        AND "createdAt" >= ${sevenDaysAgo}
      GROUP BY DATE("createdAt" AT TIME ZONE 'UTC')
      ORDER BY day ASC
    `;

    // 7-day AI vs Agent message trend
    const messagesTrend7d = await prisma.$queryRaw<Array<{ day: Date; sender: string; count: bigint }>>`
      SELECT DATE(m.timestamp AT TIME ZONE 'UTC') AS day, m.sender, COUNT(*) AS count
      FROM messages m
      JOIN conversations c ON c.id = m."conversationId"
      WHERE c."clientId" = ${clientId}
        AND m.direction = 'OUT'
        AND m.sender IN ('AI', 'AGENT')
        AND m.timestamp >= ${sevenDaysAgo}
      GROUP BY DATE(m.timestamp AT TIME ZONE 'UTC'), m.sender
      ORDER BY day ASC
    `;

    // Average first AI response time (seconds)
    const firstResponseSample = await prisma.$queryRaw<Array<{ response_secs: number }>>`
      SELECT EXTRACT(EPOCH FROM (first_out.ts - first_in.ts)) AS response_secs
      FROM (
        SELECT "conversationId", MIN(timestamp) AS ts
        FROM messages WHERE direction = 'IN'
          AND "conversationId" IN (SELECT id FROM conversations WHERE "clientId" = ${clientId})
        GROUP BY "conversationId"
      ) first_in
      JOIN (
        SELECT "conversationId", MIN(timestamp) AS ts
        FROM messages WHERE direction = 'OUT' AND sender = 'AI'
          AND "conversationId" IN (SELECT id FROM conversations WHERE "clientId" = ${clientId})
        GROUP BY "conversationId"
      ) first_out ON first_in."conversationId" = first_out."conversationId"
      WHERE first_out.ts > first_in.ts
      LIMIT 100
    `;

    // Build 7-day date labels array (fill missing days with 0)
    const dateLabels: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dateLabels.push(d.toISOString().split("T")[0]);
    }

    const leadsTrendMap = new Map<string, number>();
    for (const row of leadsTrend7d) {
      const dayStr = row.day instanceof Date
        ? row.day.toISOString().split("T")[0]
        : String(row.day).slice(0, 10);
      leadsTrendMap.set(dayStr, Number(row.count));
    }
    const leadsTrendData = dateLabels.map((day) => ({
      day,
      leads: leadsTrendMap.get(day) ?? 0,
    }));

    const msgTrendMap = new Map<string, { ai: number; agent: number }>();
    for (const row of messagesTrend7d) {
      const dayStr = row.day instanceof Date
        ? row.day.toISOString().split("T")[0]
        : String(row.day).slice(0, 10);
      if (!msgTrendMap.has(dayStr)) msgTrendMap.set(dayStr, { ai: 0, agent: 0 });
      const entry = msgTrendMap.get(dayStr)!;
      if (row.sender === "AI") entry.ai = Number(row.count);
      else if (row.sender === "AGENT") entry.agent = Number(row.count);
    }
    const messageTrendData = dateLabels.map((day) => ({
      day,
      ai: msgTrendMap.get(day)?.ai ?? 0,
      agent: msgTrendMap.get(day)?.agent ?? 0,
    }));

    // Lead status funnel
    const allStatuses = Object.values(LeadStatus);
    const statusCountMap = new Map<string, number>();
    for (const row of leadsByStatus) {
      statusCountMap.set(row.status, Number(row.count));
    }
    const leadFunnel = allStatuses.map((s) => ({
      status: s,
      count: statusCountMap.get(s) ?? 0,
    }));

    // Avg first response time
    const avgResponseSecs =
      firstResponseSample.length > 0
        ? firstResponseSample.reduce((sum, r) => sum + Number(r.response_secs), 0) /
          firstResponseSample.length
        : null;

    // All-time AI response rate
    const allTimeAiOut = await prisma.message.count({
      where: { conversation: { clientId }, sender: "AI", direction: "OUT" },
    });
    const responseRate =
      inCount > 0 ? Number((allTimeAiOut / inCount).toFixed(2)) : 0.0;

        return {
          metrics: {
            totalLeads,
            newLeadsToday,
            activeChats: openConversations + humanConversations,
            takeoverCount: humanConversations,
            responseRate,
            aiMessagesLast7d: aiOutCount,
            agentMessagesLast7d: agentOutCount,
            avgFirstResponseSeconds: avgResponseSecs
              ? Math.round(avgResponseSecs)
              : null,
          },
          statusDistribution: {
            OPEN: openConversations,
            HUMAN: humanConversations,
            CLOSED: closedConversations,
          },
          leadFunnel,
          leadsTrend: leadsTrendData,
          messageTrend: messageTrendData,
          recentConversations,
        };
      },
      { ttl: 60, tags: [`client:${slug}`, "analytics"] },
    );

    if (!data) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    return cachedJsonResponse(data, {
      maxAge: 15, // Browser cache for 15s
      sMaxAge: 45, // Edge cache for 45s
      staleWhileRevalidate: 90, // SWR grace period 90s
      isPublic: false,
      tags: [`analytics:${slug}`],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
