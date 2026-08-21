// lib/queues/workers.ts
import { boss } from "./boss";
import { sendWhatsAppMessage } from "../whatsapp/client";
import { prisma } from "../db";
import type { Job } from "pg-boss";

export async function registerWorkers() {
  console.log("👷 Registering pg-boss worker handlers...");

  interface OutboundMessagePayload {
    clientId: string;
    phone: string;
    body: string;
    messageId: string;
    mediaUrl?: string | null;
    mediaType?: "image" | "video" | "document" | null;
    buttons?: Array<{ id: string; title: string }>;
  }

  // 1. Worker: outbound-message
  // Sends a compiled outgoing message to WhatsApp API and saves the resulting Meta ID.
  try {
    await boss.work(
      "outbound-message",
      async (
        jobs: Job<OutboundMessagePayload>[] | Job<OutboundMessagePayload>,
      ) => {
        const jobList = Array.isArray(jobs) ? jobs : [jobs];
        if (jobList.length === 0) return;
        const job = jobList[0];
        const {
          clientId,
          phone,
          body,
          messageId,
          mediaUrl,
          mediaType,
          buttons,
        } = job.data as OutboundMessagePayload;

        console.log(
          `[Worker outbound-message] Processing message ID ${messageId} to ${phone} (media: ${mediaType || "none"}, buttons: ${buttons?.length || 0})`,
        );

        try {
          const waMessageId = await sendWhatsAppMessage(
            clientId,
            phone,
            body,
            mediaUrl,
            mediaType,
            buttons,
          );

          if (waMessageId && messageId) {
            await prisma.message.update({
              where: { id: messageId },
              data: { waMessageId },
            });
            console.log(
              `[Worker outbound-message] Successfully updated message ID ${messageId} with Meta ID ${waMessageId}`,
            );
          }
        } catch (err) {
          const error = err instanceof Error ? err : new Error(String(err));
          console.error(
            `[Worker outbound-message] Error in WhatsApp API call: ${error.message}`,
          );
          throw err; // Let pg-boss handle retry
        }
      },
    );
    console.log('✅ Worker "outbound-message" registered.');
  } catch (err) {
    console.error('❌ Failed to register "outbound-message" worker:', err);
  }

  interface AIReplyPayload {
    conversationId: string;
    incomingMessage: string;
  }

  // 2. Worker: ai-reply
  // Evaluates query against Knowledge Base, checks handoff intent, and computes response using Groq.
  try {
    await boss.work(
      "ai-reply",
      async (jobs: Job<AIReplyPayload>[] | Job<AIReplyPayload>) => {
        const jobList = Array.isArray(jobs) ? jobs : [jobs];
        if (jobList.length === 0) return;
        const job = jobList[0];
        const { conversationId, incomingMessage } = job.data as AIReplyPayload;
        console.log(
          `[Worker ai-reply] Processing conversation ID ${conversationId}`,
        );

        const { retrieveRelevantContext } = await import("@/lib/ai/retrieval");
        const { generateAIReply } = await import("@/lib/ai/reply");
        const { detectHandoffIntent } = await import("@/lib/ai/handoff");
        const { createCalendarEvent } =
          await import("@/lib/calendar/google-calendar");
        const { ConversationStatus, MessageDirection, MessageSender } =
          await import("@prisma/client");

        // 1. Fetch conversation details
        const conversation = await prisma.conversation.findUnique({
          where: { id: conversationId },
          include: {
            lead: true,
            client: true,
            messages: {
              orderBy: { timestamp: "asc" },
              take: 15, // context window
            },
          },
        });

        if (!conversation) {
          console.warn(
            `[Worker ai-reply] Conversation ${conversationId} not found.`,
          );
          return;
        }

        // Check if calendar scheduling is active for this client
        const calendarConfig = await prisma.calendarConfig.findUnique({
          where: { clientId: conversation.clientId },
          select: { id: true },
        });
        const calendarEnabled = !!calendarConfig;

        // If takeover is active, AI must ignore
        if (conversation.status === ConversationStatus.HUMAN) {
          console.log(
            `[Worker ai-reply] Conversation ${conversationId} is in HUMAN mode. Bypassing AI reply.`,
          );
          return;
        }

        // 2. Check for human handoff request
        const isHandoff = detectHandoffIntent(incomingMessage);
        if (isHandoff) {
          console.log(
            `[Worker ai-reply] Handoff intent detected. Switching conversation ${conversationId} to HUMAN mode.`,
          );

          await prisma.conversation.update({
            where: { id: conversationId },
            data: { status: ConversationStatus.HUMAN },
          });

          // Optional greeting alert
          const handoffAlert = `Got it. I am connecting you with one of our human representatives right away. They will reply to you here shortly!`;
          const alertMsg = await prisma.message.create({
            data: {
              conversationId,
              direction: MessageDirection.OUT,
              sender: MessageSender.SYSTEM,
              body: handoffAlert,
            },
          });

          await queueOutboundMessage(
            conversation.clientId,
            conversation.lead.phone,
            handoffAlert,
            alertMsg.id,
          );
          return;
        }

        // 3. Hybrid RAG Search
        // Combines active property thread pinning, lead campaign notes, and hybrid SQL+vector search
        let searchInterfaceQuery = incomingMessage;
        const userMessages = conversation.messages.filter(
          (m) => m.direction === MessageDirection.IN,
        );
        if (userMessages.length > 1 && incomingMessage.length < 35) {
          const lastUserMessage = userMessages[userMessages.length - 2];
          searchInterfaceQuery = `${lastUserMessage.body} ${incomingMessage}`;
          console.log(
            `[Worker ai-reply] Short follow-up detected. Enriched search query to: "${searchInterfaceQuery}"`,
          );
        }

        const retrievalRes = await retrieveRelevantContext(
          conversation.clientId,
          searchInterfaceQuery,
          {
            activePropertyId: conversation.activePropertyId,
            leadNotes: conversation.lead.notes,
          },
        );

        // If active property changed or pinned, update conversation record
        if (retrievalRes.activePropertyId !== conversation.activePropertyId) {
          await prisma.conversation.update({
            where: { id: conversationId },
            data: { activePropertyId: retrievalRes.activePropertyId },
          });
          console.log(
            `📌 [Worker ai-reply] Updated conversation ${conversationId} activePropertyId to: ${retrievalRes.activePropertyId}`,
          );
        }

        // 4. Generate response using Groq
        const history = conversation.messages.map((m) => ({
          direction: m.direction,
          body: m.body,
        }));

        const replyText = await generateAIReply({
          clientId: conversation.clientId,
          leadName: conversation.lead.name,
          leadPhone: conversation.lead.phone,
          conversationHistory: history,
          context: retrievalRes.context,
          userMessage: incomingMessage,
          calendarEnabled,
        });

        // Parse and extract scheduling tag [SCHEDULE_MEETING: datetime]
        let cleanReplyText = replyText;
        let scheduledMeetingConfirmation: string | null = null;
        let suggestionButtons: Array<{ id: string; title: string }> = [];

        // 1. Check for slot suggestion tag [SUGGEST_MEETING_SLOTS]
        const suggestSlotsRegex = /\[SUGGEST_MEETING_SLOTS\]/i;
        const hasSuggestionTag = suggestSlotsRegex.test(cleanReplyText);

        if (hasSuggestionTag && calendarEnabled) {
          cleanReplyText = cleanReplyText.replace(suggestSlotsRegex, "").trim();
          try {
            const { getAvailableSlots } =
              await import("@/lib/calendar/google-calendar");

            // Suggest slots for tomorrow
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);

            const freeSlots = await getAvailableSlots(
              conversation.clientId,
              tomorrow,
            );

            if (freeSlots && freeSlots.length > 0) {
              suggestionButtons = freeSlots.slice(0, 3).map((slot) => {
                const id = `book_slot:${slot.toISOString().slice(0, 16)}`;
                const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
                const dayName = days[slot.getDay()];
                const hours = slot.getHours();
                const minutes = slot.getMinutes();
                const ampm = hours >= 12 ? "PM" : "AM";
                const displayHour = hours % 12 || 12;
                const displayMinutes = String(minutes).padStart(2, "0");
                const title = `${dayName} ${displayHour}:${displayMinutes} ${ampm}`.slice(0, 20);
                return { id, title };
              });
            }
          } catch (slotErr) {
            console.error(
              `[Worker ai-reply] Failed to fetch available slots:`,
              slotErr,
            );
          }
        }

        // 2. Check for dynamic AI buttons: [BUTTONS: Option 1 | Option 2 | Option 3]
        const dynamicButtonsRegex = /(?:[-•\s]*)\[BUTTONS:\s*([^\]]+)\]?/gi;
        let dynamicMatch;
        while ((dynamicMatch = dynamicButtonsRegex.exec(cleanReplyText)) !== null) {
          if (dynamicMatch[1] && suggestionButtons.length === 0) {
            const rawOptions = dynamicMatch[1]
              .split("|")
              .map((opt) => opt.replace(/[*_~`]/g, "").trim())
              .filter((opt) => opt.length > 0);

            suggestionButtons = rawOptions.slice(0, 3).map((optTitle, index) => {
              const safeTitle = optTitle.slice(0, 20);
              const safeId = `quick_btn_${index}_${safeTitle.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 15)}`;
              return { id: safeId, title: safeTitle };
            });
          }
        }
        cleanReplyText = cleanReplyText.replace(dynamicButtonsRegex, "").trim();

        const scheduleMeetingRegex = /\[SCHEDULE_MEETING:\s*([^\]]+)\]/i;
        const scheduleMatch = scheduleMeetingRegex.exec(replyText);
        if (scheduleMatch && calendarEnabled) {
          const datetimeStr = scheduleMatch[1].trim();
          cleanReplyText = cleanReplyText
            .replace(scheduleMeetingRegex, "")
            .trim();

          try {
            const parsedDate = new Date(datetimeStr);
            if (isNaN(parsedDate.getTime())) {
              throw new Error(`Invalid datetime: ${datetimeStr}`);
            }

            const createdEvent = await createCalendarEvent({
              clientId: conversation.clientId,
              leadName: conversation.lead.name,
              leadEmail: conversation.lead.email,
              conversationId,
              leadId: conversation.lead.id,
              startTime: parsedDate,
            });

            // Build a rich confirmation line to append to the message
            const formattedDate = parsedDate.toLocaleString("en-IN", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });
            scheduledMeetingConfirmation = `\n\n✅ *Meeting Confirmed!*\n📅 ${formattedDate}${
              createdEvent.meetingLink
                ? `\n🔗 Join: ${createdEvent.meetingLink}`
                : ""
            }\n\nYou'll receive a calendar invitation shortly.`;

            console.log(
              `📅 [Worker ai-reply] Scheduled meeting for lead ${conversation.lead.name} at ${parsedDate.toISOString()}`,
            );
          } catch (scheduleErr) {
            const errMsg =
              scheduleErr instanceof Error
                ? scheduleErr.message
                : String(scheduleErr);
            console.error(
              `[Worker ai-reply] Failed to schedule meeting: ${errMsg}`,
            );
            // Don't fail the whole reply — just skip the meeting confirmation
          }
        }

        // Combine reply text with meeting confirmation if applicable
        const finalReplyText = scheduledMeetingConfirmation
          ? cleanReplyText + scheduledMeetingConfirmation
          : cleanReplyText;

        // Improved regexes: handle leading list markers (- [SEND_IMAGE: ...]) and optional closing bracket ] if truncated
        const imageGlobalRegex = /(?:[-•\s]*)\[SEND_IMAGE:\s*([^\s\]]+)\]?/gi;
        const videoGlobalRegex = /(?:[-•\s]*)\[SEND_VIDEO:\s*([^\s\]]+)\]?/gi;

        const imageUrls: string[] = [];
        const videoUrls: string[] = [];
        let processedReplyText = finalReplyText;

        let match;
        while ((match = imageGlobalRegex.exec(finalReplyText)) !== null) {
          if (match[1] && !imageUrls.includes(match[1])) {
            imageUrls.push(match[1]);
          }
        }
        processedReplyText = processedReplyText
          .replace(imageGlobalRegex, "")
          .trim();

        while ((match = videoGlobalRegex.exec(finalReplyText)) !== null) {
          if (match[1] && !videoUrls.includes(match[1])) {
            videoUrls.push(match[1]);
          }
        }
        processedReplyText = processedReplyText
          .replace(videoGlobalRegex, "")
          .trim();

        // Clean up orphaned intro sentences for media if media URLs were extracted
        if (imageUrls.length > 0 || videoUrls.length > 0) {
          processedReplyText = processedReplyText
            .replace(
              /(?:📸|🎥|📷)?\s*(?:Take a look at|Here are|Check out|Visuals|Images|Photos|Videos|Pictures)[^.\n]*:?\s*$/gi,
              "",
            )
            .trim();
        }

        // 5. Save main AI text message
        const aiMsg = await prisma.message.create({
          data: {
            conversationId,
            direction: MessageDirection.OUT,
            sender: MessageSender.AI,
            body: processedReplyText,
          },
        });

        // Update last message timestamp
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { lastMessageAt: new Date() },
        });

        // 6. Queue outbound text message delivery (only if we have text or buttons to send)
        if (processedReplyText || suggestionButtons.length > 0) {
          let textToSend = processedReplyText;
          if (!textToSend && suggestionButtons.length > 0) {
            textToSend = "Please select one of the available slots below:";
          }
          await queueOutboundMessage(
            conversation.clientId,
            conversation.lead.phone,
            textToSend,
            aiMsg.id,
            null,
            null,
            suggestionButtons.length > 0 ? suggestionButtons : undefined,
          );
        } else {
          console.log(
            `[Worker ai-reply] Skipped queuing empty outbound text message for convo ${conversationId} as it contains media only or is empty.`,
          );
        }

        // Save and queue separate messages for each image attachment
        for (const imgUrl of imageUrls) {
          const imgMsg = await prisma.message.create({
            data: {
              conversationId,
              direction: MessageDirection.OUT,
              sender: MessageSender.AI,
              body: "", // empty body, pure media
              mediaUrl: imgUrl,
              mediaType: "image",
            },
          });
          await queueOutboundMessage(
            conversation.clientId,
            conversation.lead.phone,
            "",
            imgMsg.id,
            imgUrl,
            "image",
          );
        }

        // Save and queue separate messages for each video attachment
        for (const vidUrl of videoUrls) {
          const vidMsg = await prisma.message.create({
            data: {
              conversationId,
              direction: MessageDirection.OUT,
              sender: MessageSender.AI,
              body: "", // empty body, pure media
              mediaUrl: vidUrl,
              mediaType: "video",
            },
          });
          await queueOutboundMessage(
            conversation.clientId,
            conversation.lead.phone,
            "",
            vidMsg.id,
            vidUrl,
            "video",
          );
        }
      },
    );
    console.log('✅ Worker "ai-reply" registered (active).');
  } catch (err) {
    console.error('❌ Failed to register "ai-reply" worker:', err);
  }
}
export async function queueOutboundMessage(
  clientId: string,
  phone: string,
  body: string,
  messageId: string,
  mediaUrl?: string | null,
  mediaType?: "image" | "video" | "document" | null,
  buttons?: Array<{ id: string; title: string }>,
) {
  const jobId = await boss.send(
    "outbound-message",
    { clientId, phone, body, messageId, mediaUrl, mediaType, buttons },
    { retryLimit: 3, retryDelay: 10 },
  );
  console.log(`[Queue] Queued outbound-message job. Job ID: ${jobId}`);
  return jobId;
}

export async function queueAIReply(
  conversationId: string,
  incomingMessage: string,
) {
  const jobId = await boss.send("ai-reply", {
    conversationId,
    incomingMessage,
  });
  console.log(`[Queue] Queued ai-reply job. Job ID: ${jobId}`);
  return jobId;
}
