// app/api/jobs/ai-reply/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { queueOutboundMessage, AIReplyPayload, verifyJobAuth } from "@/lib/queues/qstash";
import { sendWhatsAppMessage } from "@/lib/whatsapp/client";
import { retrieveRelevantContext } from "@/lib/ai/retrieval";
import { generateAIReply } from "@/lib/ai/reply";
import { detectHandoffIntent } from "@/lib/ai/handoff";
import { createCalendarEvent, getAvailableSlots } from "@/lib/calendar/google-calendar";
import { ConversationStatus, MessageDirection, MessageSender } from "@prisma/client";

export async function processAIReply(payload: AIReplyPayload): Promise<{
  ok: boolean;
  messageId?: string;
  skipped?: string;
  handoff?: boolean;
  error?: string;
}> {
  try {
    const { conversationId, incomingMessage } = payload;

    console.log(`[Job ai-reply] Processing conversation ID ${conversationId}`);

    // 1. Fetch conversation details + client configs in a single optimized DB query
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        lead: true,
        client: {
          include: {
            calendarConfig: true,
            whatsAppConfig: true,
          },
        },
        messages: {
          orderBy: { timestamp: "asc" },
          take: 15, // context window
        },
      },
    });

    if (!conversation) {
      console.warn(`[Job ai-reply] Conversation ${conversationId} not found.`);
      return { ok: false, error: "Conversation not found" };
    }

    if (!conversation.client?.isActive || (conversation.client?.expiresAt && conversation.client.expiresAt < new Date())) {
      console.log(
        `[Job ai-reply] Client ${conversation.clientId} is inactive or expired. Bypassing AI reply.`,
      );
      return { ok: true, skipped: "CLIENT_INACTIVE" };
    }

    const calendarEnabled = !!conversation.client?.calendarConfig;

    // If takeover is active, AI must ignore
    if (conversation.status === ConversationStatus.HUMAN) {
      console.log(
        `[Job ai-reply] Conversation ${conversationId} is in HUMAN mode. Bypassing AI reply.`,
      );
      return { ok: true, skipped: "HUMAN_MODE" };
    }

    // 2. Check for human handoff request
    const isHandoff = detectHandoffIntent(incomingMessage);
    if (isHandoff) {
      console.log(
        `[Job ai-reply] Handoff intent detected. Switching conversation ${conversationId} to HUMAN mode.`,
      );

      await prisma.conversation.update({
        where: { id: conversationId },
        data: { status: ConversationStatus.HUMAN },
      });

      const handoffAlert = `Got it. I am connecting you with one of our human representatives right away. They will reply to you here shortly!`;
      const alertMsg = await prisma.message.create({
        data: {
          conversationId,
          direction: MessageDirection.OUT,
          sender: MessageSender.SYSTEM,
          body: handoffAlert,
        },
      });

      try {
        const waMessageId = await sendWhatsAppMessage(
          conversation.clientId,
          conversation.lead.phone,
          handoffAlert,
          null,
          null,
          undefined,
          conversation.client,
        );
        if (waMessageId) {
          await prisma.message.update({
            where: { id: alertMsg.id },
            data: { waMessageId },
          });
        }
      } catch {
        await queueOutboundMessage(
          conversation.clientId,
          conversation.lead.phone,
          handoffAlert,
          alertMsg.id,
        );
      }
      return { ok: true, handoff: true };
    }

    // 3. Hybrid RAG Search
    const isSalutation =
      /^(hi|hello|hey|hola|namaste|good\s*(morning|afternoon|evening|day)|yo|ok|okay|thanks|thank\s*you|cool|great|sure|fine|howdy|what'?s\s*up|sup)(\s+(there|mate|bro|buddy|sir|alex|priya|team|everyone|all))?[!.,\s]*$/i.test(
        incomingMessage.trim(),
      );

    let retrievalRes: {
      context: string;
      matchedDocIds: string[];
      activePropertyId: string | null;
      isDiscoveryMode: boolean;
      suggestedButtons: Array<{ id: string; title: string }>;
    };

    if (isSalutation) {
      console.log(`👋 [Job ai-reply] Pure salutation/greeting detected. Fast-tracking response without heavy RAG search.`);
      retrievalRes = {
        context: "",
        matchedDocIds: [],
        activePropertyId: conversation.activePropertyId,
        isDiscoveryMode: false,
        suggestedButtons: [
          { id: "explore_projects", title: "Explore Projects" },
          { id: "book_site_visit", title: "Book Site Visit" },
          { id: "speak_agent", title: "Speak to Agent" },
        ],
      };
    } else {
      retrievalRes = await retrieveRelevantContext(
        conversation.clientId,
        incomingMessage,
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
          `📌 [Job ai-reply] Updated conversation ${conversationId} activePropertyId to: ${retrievalRes.activePropertyId}`,
        );
      }
    }

    // 4. Generate response using Groq
    const history = conversation.messages.map((m) => ({
      direction: m.direction,
      body: m.body,
    }));

    const storedMetadata = conversation.metadata as Record<string, string> | null;

    const replyText = await generateAIReply({
      clientId: conversation.clientId,
      leadName: conversation.lead.name,
      leadPhone: conversation.lead.phone,
      conversationHistory: history,
      context: retrievalRes.context,
      userMessage: incomingMessage,
      calendarEnabled,
      conversationMetadata: storedMetadata,
      client: conversation.client,
      leadNotes: conversation.lead.notes,
    });

    // 4.5 Extract and persist lead preferences from the incoming message
    // This builds a memory profile in conversation.metadata for future turns
    const updatedMeta: Record<string, string> = { ...(storedMetadata || {}) };
    let metaUpdated = false;
    const msgLower = incomingMessage.toLowerCase();

    // Budget detection
    const budgetMatch = msgLower.match(/(\d+(?:\.\d+)?)\s*(cr|crore|lakh|lac|l|k|m|million)/i);
    if (budgetMatch && !updatedMeta.budget) {
      updatedMeta.budget = budgetMatch[0];
      metaUpdated = true;
    }
    // BHK preference
    const bhkMatch = msgLower.match(/(\d+)\s*(?:bhk|bedroom|bed)/i);
    if (bhkMatch && !updatedMeta.bhk) {
      updatedMeta.bhk = `${bhkMatch[1]} BHK`;
      metaUpdated = true;
    }
    // Location preference
    const locMatch = msgLower.match(/(?:in|at|near|around)\s+([a-zA-Z]{3,20})/i);
    if (locMatch && !updatedMeta.location) {
      updatedMeta.location = locMatch[1];
      metaUpdated = true;
    }
    // Timeline
    if ((msgLower.includes("ready to move") || msgLower.includes("immediate")) && !updatedMeta.timeline) {
      updatedMeta.timeline = "Ready to move in";
      metaUpdated = true;
    } else if ((msgLower.includes("6 month") || msgLower.includes("six month")) && !updatedMeta.timeline) {
      updatedMeta.timeline = "Within 6 months";
      metaUpdated = true;
    } else if ((msgLower.includes("just browse") || msgLower.includes("exploring") || msgLower.includes("looking around")) && !updatedMeta.timeline) {
      updatedMeta.timeline = "Just browsing";
      metaUpdated = true;
    }

    // Persist updated metadata back to conversation
    if (metaUpdated) {
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { metadata: updatedMeta },
      });
      console.log(`📝 [Job ai-reply] Updated conversation ${conversationId} metadata:`, updatedMeta);
    }

    let cleanReplyText = replyText;
    let scheduledMeetingConfirmation: string | null = null;
    let suggestionButtons: Array<{ id: string; title: string }> = [];

    // Check for slot suggestion tag [SUGGEST_MEETING_SLOTS]
    const suggestSlotsRegex = /\[SUGGEST_MEETING_SLOTS\]/i;
    const hasSuggestionTag = suggestSlotsRegex.test(cleanReplyText);

    if (hasSuggestionTag && calendarEnabled) {
      cleanReplyText = cleanReplyText.replace(suggestSlotsRegex, "").trim();
      try {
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
        console.error(`[Job ai-reply] Failed to fetch available slots:`, slotErr);
      }
    }

    // Dynamic AI buttons: [BUTTONS: Option 1 | Option 2 | Option 3]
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

    // Meeting scheduling: [SCHEDULE_MEETING: datetime]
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
          `📅 [Job ai-reply] Scheduled meeting for lead ${conversation.lead.name} at ${parsedDate.toISOString()}`,
        );
      } catch (scheduleErr) {
        const errMsg =
          scheduleErr instanceof Error
            ? scheduleErr.message
            : String(scheduleErr);
        console.error(`[Job ai-reply] Failed to schedule meeting: ${errMsg}`);
      }
    }

    const finalReplyText = scheduledMeetingConfirmation
      ? cleanReplyText + scheduledMeetingConfirmation
      : cleanReplyText;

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

    // 6. Direct Outbound Message Delivery (Bypasses redundant 2nd QStash hop to save ~3-5s)
    if (processedReplyText || suggestionButtons.length > 0) {
      let textToSend = processedReplyText;
      if (!textToSend && suggestionButtons.length > 0) {
        textToSend = "Please select one of the available slots below:";
      }

      try {
        console.log(
          `⚡ [Job ai-reply] Directly dispatching WhatsApp reply to ${conversation.lead.phone}...`,
        );
        const waMessageId = await sendWhatsAppMessage(
          conversation.clientId,
          conversation.lead.phone,
          textToSend,
          null,
          null,
          suggestionButtons.length > 0 ? suggestionButtons : undefined,
          conversation.client,
        );

        if (waMessageId) {
          await prisma.message.update({
            where: { id: aiMsg.id },
            data: { waMessageId },
          });
          console.log(
            `✅ [Job ai-reply] Message delivered directly via Meta. ID: ${waMessageId}`,
          );
        }
      } catch (sendErr) {
        console.error(
          `⚠️ [Job ai-reply] Direct dispatch failed, falling back to QStash queue:`,
          sendErr,
        );
        await queueOutboundMessage(
          conversation.clientId,
          conversation.lead.phone,
          textToSend,
          aiMsg.id,
          null,
          null,
          suggestionButtons.length > 0 ? suggestionButtons : undefined,
        );
      }
    }

    // Save and send separate messages for each image attachment
    for (const imgUrl of imageUrls) {
      const imgMsg = await prisma.message.create({
        data: {
          conversationId,
          direction: MessageDirection.OUT,
          sender: MessageSender.AI,
          body: "",
          mediaUrl: imgUrl,
          mediaType: "image",
        },
      });

      try {
        const waId = await sendWhatsAppMessage(
          conversation.clientId,
          conversation.lead.phone,
          "",
          imgUrl,
          "image",
          undefined,
          conversation.client,
        );
        if (waId) {
          await prisma.message.update({
            where: { id: imgMsg.id },
            data: { waMessageId: waId },
          });
        }
      } catch {
        await queueOutboundMessage(
          conversation.clientId,
          conversation.lead.phone,
          "",
          imgMsg.id,
          imgUrl,
          "image",
        );
      }
    }

    // Save and send separate messages for each video attachment
    for (const vidUrl of videoUrls) {
      const vidMsg = await prisma.message.create({
        data: {
          conversationId,
          direction: MessageDirection.OUT,
          sender: MessageSender.AI,
          body: "",
          mediaUrl: vidUrl,
          mediaType: "video",
        },
      });

      try {
        const waId = await sendWhatsAppMessage(
          conversation.clientId,
          conversation.lead.phone,
          "",
          vidUrl,
          "video",
          undefined,
          conversation.client,
        );
        if (waId) {
          await prisma.message.update({
            where: { id: vidMsg.id },
            data: { waMessageId: waId },
          });
        }
      } catch {
        await queueOutboundMessage(
          conversation.clientId,
          conversation.lead.phone,
          "",
          vidMsg.id,
          vidUrl,
          "video",
        );
      }
    }

    return { ok: true, messageId: aiMsg.id };
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("[Job ai-reply] Critical error processing AI reply job:", error);
    return { ok: false, error: error.message };
  }
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const isAuthorized = await verifyJobAuth(request, rawBody);

    if (!isAuthorized) {
      console.warn("⚠️ Unauthorized attempt to trigger /api/jobs/ai-reply");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody) as AIReplyPayload;
    const result = await processAIReply(payload);
    return NextResponse.json(result, { status: result.error ? 500 : 200 });
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
