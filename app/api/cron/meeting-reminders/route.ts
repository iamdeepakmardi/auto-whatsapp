// app/api/cron/meeting-reminders/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { MessageDirection, MessageSender } from "@prisma/client";

/**
 * GET/POST: Automated cron job to dispatch WhatsApp meeting reminders.
 * Sends reminders for confirmed site visits / consultations:
 * - 24 hours prior
 * - 2 hours prior
 */
export async function GET(request: NextRequest) {
  return handleReminders(request);
}

export async function POST(request: NextRequest) {
  return handleReminders(request);
}

async function handleReminders(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      console.warn(
        "⚠️ Unauthorized attempt to trigger Meeting Reminders cron.",
      );
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    console.log(
      `⏰ Checking upcoming scheduled meetings between ${now.toISOString()} and ${in24Hours.toISOString()}...`,
    );

    // Fetch confirmed upcoming meetings
    const upcomingMeetings = await prisma.scheduledMeeting.findMany({
      where: {
        status: "CONFIRMED",
        startTime: {
          gte: now,
          lte: in24Hours,
        },
        client: {
          isActive: true,
          whatsappEnabled: true,
        },
      },
      include: {
        client: true,
        lead: true,
      },
    });

    console.log(
      `📅 Found ${upcomingMeetings.length} upcoming meetings to evaluate.`,
    );

    let remindersSent = 0;
    const { queueOutboundMessage } = await import("@/lib/queues/workers");

    for (const meeting of upcomingMeetings) {
      const diffMs = meeting.startTime.getTime() - now.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);

      // We send a 24-hour reminder (when between 23h and 24h away)
      // or a 2-hour reminder (when between 1.5h and 2.5h away)
      const is24hWindow = diffHours >= 22.5 && diffHours <= 24.5;
      const is2hWindow = diffHours >= 1.5 && diffHours <= 2.5;

      if (!is24hWindow && !is2hWindow) {
        continue;
      }

      // Check if a reminder was already recorded in conversation messages in the last 6 hours
      const recentReminder = await prisma.message.findFirst({
        where: {
          conversation: { leadId: meeting.leadId },
          body: { contains: "Meeting Reminder" },
          timestamp: {
            gte: new Date(now.getTime() - 6 * 60 * 60 * 1000),
          },
        },
      });

      if (recentReminder) {
        continue; // Already reminded recently
      }

      const formattedTime = meeting.startTime.toLocaleString("en-IN", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      const timingLabel = is2hWindow ? "in about 2 hours" : "tomorrow";
      const reminderBody = `⏰ Meeting Reminder: Hello ${meeting.lead.name}! Your property consultation with ${meeting.client.name} is scheduled for ${timingLabel} (${formattedTime}).${
        meeting.meetingLink ? `\n🔗 Meet link: ${meeting.meetingLink}` : ""
      }\n\nPlease let us know if you need to reschedule or have any questions!`;

      // Find or create conversation to attach message
      let conversation = await prisma.conversation.findUnique({
        where: { leadId: meeting.leadId },
      });

      if (!conversation) {
        conversation = await prisma.conversation.create({
          data: {
            clientId: meeting.clientId,
            leadId: meeting.leadId,
          },
        });
      }

      const msg = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          direction: MessageDirection.OUT,
          sender: MessageSender.SYSTEM,
          body: reminderBody,
        },
      });

      await queueOutboundMessage(
        meeting.clientId,
        meeting.lead.phone,
        reminderBody,
        msg.id,
      );

      remindersSent++;
    }

    return NextResponse.json({
      success: true,
      remindersSent,
      evaluated: upcomingMeetings.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("❌ Meeting Reminders Cron Failed:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
