// lib/queues/workers.ts
import { boss } from "./boss";
import { sendWhatsAppMessage } from "../whatsapp/client";
import { prisma } from "../db";

export async function registerWorkers() {
  console.log("👷 Registering pg-boss worker handlers...");

  // 1. Worker: outbound-message
  // Sends a compiled outgoing message to WhatsApp API and saves the resulting Meta ID.
  try {
    await boss.work("outbound-message", async (job: any) => {
      const { clientId, phone, body, messageId } = job.data;

      console.log(
        `[Worker outbound-message] Processing message ID ${messageId} to ${phone}`,
      );

      try {
        const waMessageId = await sendWhatsAppMessage(clientId, phone, body);

        if (waMessageId && messageId) {
          await prisma.message.update({
            where: { id: messageId },
            data: { waMessageId },
          });
          console.log(
            `[Worker outbound-message] Successfully updated message ID ${messageId} with Meta ID ${waMessageId}`,
          );
        }
      } catch (err: any) {
        console.error(
          `[Worker outbound-message] Error in WhatsApp API call: ${err.message}`,
        );
        throw err; // Let pg-boss handle retry
      }
    });
    console.log('✅ Worker "outbound-message" registered.');
  } catch (err: any) {
    console.error('❌ Failed to register "outbound-message" worker:', err);
  }

  // 2. Worker: ai-reply
  // Evaluates query against Knowledge Base, checks handoff intent, and computes response using Groq.
  try {
    await boss.work("ai-reply", async (job: any) => {
      const { conversationId, incomingMessage } = job.data;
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

      // 5. Save AI message
      const aiMsg = await prisma.message.create({
        data: {
          conversationId,
          direction: MessageDirection.OUT,
          sender: MessageSender.AI,
          body: replyText,
        },
      });

      // Update last message timestamp
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: new Date() },
      });

      // 6. Queue outbound delivery
      await queueOutboundMessage(
        conversation.clientId,
        conversation.lead.phone,
        replyText,
        aiMsg.id,
      );
    });
    console.log('✅ Worker "ai-reply" registered (active).');
  } catch (err: any) {
    console.error('❌ Failed to register "ai-reply" worker:', err);
  }
}
export async function queueOutboundMessage(
  clientId: string,
  phone: string,
  body: string,
  messageId: string,
) {
  const jobId = await boss.send(
    "outbound-message",
    { clientId, phone, body, messageId },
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
