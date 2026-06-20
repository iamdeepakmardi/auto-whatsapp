// lib/queues/workers.ts
import { boss } from "./boss";
import { sendWhatsAppMessage } from "../whatsapp/client";
import { prisma } from "../db";
import { Job } from "pg-boss";

export async function registerWorkers() {
  console.log("👷 Registering pg-boss worker handlers...");

  interface OutboundMessagePayload {
    clientId: string;
    phone: string;
    body: string;
    messageId: string;
    mediaUrl?: string | null;
    mediaType?: "image" | "video" | "document" | null;
  }

  // 1. Worker: outbound-message
  // Sends a compiled outgoing message to WhatsApp API and saves the resulting Meta ID.
  try {
    await boss.work(
      "outbound-message",
      async (job: Job<unknown> | Job<unknown>[]) => {
        if (Array.isArray(job)) return;
        const { clientId, phone, body, messageId, mediaUrl, mediaType } =
          job.data as OutboundMessagePayload;

        console.log(
          `[Worker outbound-message] Processing message ID ${messageId} to ${phone} (media: ${mediaType || "none"})`,
        );

        try {
          const waMessageId = await sendWhatsAppMessage(
            clientId,
            phone,
            body,
            mediaUrl,
            mediaType,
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
    await boss.work("ai-reply", async (job: Job<unknown> | Job<unknown>[]) => {
      if (Array.isArray(job)) return;
      const { conversationId, incomingMessage } = job.data as AIReplyPayload;
      console.log(
        `[Worker ai-reply] Processing conversation ID ${conversationId}`,
      );

      const { retrieveRelevantContext } = await import("@/lib/ai/retrieval");
      const { generateAIReply } = await import("@/lib/ai/reply");
      const { detectHandoffIntent } = await import("@/lib/ai/handoff");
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

      // 3. RAG Search
      const context = await retrieveRelevantContext(
        conversation.clientId,
        incomingMessage,
      );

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
        context,
        userMessage: incomingMessage,
      });

      // Parse and extract all image/video URLs from replyText
      const imageUrls: string[] = [];
      const videoUrls: string[] = [];
      let cleanReplyText = replyText;

      const imageGlobalRegex = /\[SEND_IMAGE:\s*([^\s\]]+)\]/gi;
      const videoGlobalRegex = /\[SEND_VIDEO:\s*([^\s\]]+)\]/gi;

      let match;
      while ((match = imageGlobalRegex.exec(replyText)) !== null) {
        imageUrls.push(match[1]);
      }
      cleanReplyText = cleanReplyText.replace(imageGlobalRegex, "").trim();

      while ((match = videoGlobalRegex.exec(replyText)) !== null) {
        videoUrls.push(match[1]);
      }
      cleanReplyText = cleanReplyText.replace(videoGlobalRegex, "").trim();

      // 5. Save main AI text message
      const aiMsg = await prisma.message.create({
        data: {
          conversationId,
          direction: MessageDirection.OUT,
          sender: MessageSender.AI,
          body: cleanReplyText,
        },
      });

      // Update last message timestamp
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: new Date() },
      });

      // 6. Queue outbound text message delivery
      await queueOutboundMessage(
        conversation.clientId,
        conversation.lead.phone,
        cleanReplyText,
        aiMsg.id,
      );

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
    });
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
) {
  const jobId = await boss.send(
    "outbound-message",
    { clientId, phone, body, messageId, mediaUrl, mediaType },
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
