// app/api/cron/cleanup/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const xCronSecret = request.headers.get("x-cron-secret");
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    const isAuthorized =
      (cronSecret && xCronSecret === cronSecret) ||
      (cronSecret && authHeader === `Bearer ${cronSecret}`);

    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("🧹 Running automated client expiry cleanup cron...");

    const now = new Date();
    const result = await prisma.client.updateMany({
      where: {
        expiresAt: { lt: now },
        isActive: true,
      },
      data: {
        isActive: false, // Automatically disable expired accounts
      },
    });

    console.log(
      `✅ Automated cleanup finished. Disabled ${result.count} expired clients.`,
    );

    // Close conversations that have been inactive (lastMessageAt older than 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const closedConvos = await prisma.conversation.updateMany({
      where: {
        status: { in: ["OPEN", "HUMAN"] },
        lastMessageAt: { lt: thirtyDaysAgo },
      },
      data: {
        status: "CLOSED",
      },
    });

    console.log(
      `✅ Stale conversations cleanup finished. Closed ${closedConvos.count} conversations.`,
    );

    return NextResponse.json({
      success: true,
      disabledCount: result.count,
      closedConversationsCount: closedConvos.count,
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("❌ Client cleanup cron failed:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
