// app/api/webhooks/whatsapp/route.ts
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import {
  LeadStatus,
  ConversationStatus,
  MessageDirection,
  MessageSender,
} from "@prisma/client";
import { decrypt } from "@/lib/crypto";

// GET: Verification for Meta Webhook setup
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token) {
    // Locate client matching the verification token (webhookSecret) by checking all configs
    const configs = await prisma.whatsAppConfig.findMany();
    const config = configs.find((c) => {
      try {
        return decrypt(c.webhookSecret) === token;
      } catch {
        return false;
      }
    });

    if (config) {
      console.log(
        `✅ Webhook verified successfully for Client ID ${config.clientId}`,
      );
      return new Response(challenge);
    }
  }

  console.warn(
    "❌ Webhook verification failed. Invalid subscribe mode or verify token.",
  );
  return new Response("Forbidden", { status: 403 });
}

// POST: Handles incoming WhatsApp messages from Meta
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-hub-signature-256");

    if (!signature) {
      console.warn(
        "⚠️ Missing x-hub-signature-256 header. Request unauthenticated.",
      );
      return new Response("Unauthorized", { status: 401 });
    }

    const payload = JSON.parse(rawBody);

    // Get metadata phone number id to resolve target tenant client
    const value = payload?.entry?.[0]?.changes?.[0]?.value;
    const phoneNumberId = value?.metadata?.phone_number_id;

    if (!phoneNumberId) {
      // Not a message event we parse, return 200 to acknowledge receipt
      return NextResponse.json({ ok: true });
    }

    const config = await prisma.whatsAppConfig.findFirst({
      where: { phoneNumberId },
      include: { client: true },
    });

    if (!config || !config.client.isActive) {
      console.warn(
        `⚠️ Received message for unconfigured or inactive WhatsApp number: ${phoneNumberId}`,
      );
      return NextResponse.json({ ok: true }); // Acknowledge Meta to prevent webhook retries
    }

    // Decrypt the webhook secret
    const decryptedWebhookSecret = decrypt(config.webhookSecret);

    // Verify HMAC SHA256 Signature using client's webhook secret
    const expectedSignature =
      "sha256=" +
      crypto
        .createHmac("sha256", decryptedWebhookSecret)
        .update(rawBody)
        .digest("hex");

    if (signature !== expectedSignature) {
      console.warn("❌ Webhook signature validation failed.");
      return new Response("Unauthorized", { status: 401 });
    }

    const message = value.messages?.[0];
    if (!message || message.type !== "text") {
      // Ignored non-text messages (images, audio, etc.) for MVP - return 200
      return NextResponse.json({ ok: true });
    }

    const fromPhone = "+" + message.from; // Normalized to E.164
    const bodyText = message.text?.body || "";
    const waMessageId = message.id;

    // Get profile contact name if any
    const contactName =
      payload?.entry?.[0]?.changes?.[0]?.value?.contacts?.[0]?.profile?.name ||
      fromPhone;

    // Atomically find/create lead + conversation and write message
    const result = await prisma.$transaction(async (tx) => {
      // 1. Get or create Lead
      let lead = await tx.lead.findUnique({
        where: {
          clientId_phone: {
            clientId: config.clientId,
            phone: fromPhone,
          },
        },
      });

      let isNewLead = false;
      if (!lead) {
        isNewLead = true;
        lead = await tx.lead.create({
          data: {
            clientId: config.clientId,
            name: contactName,
            phone: fromPhone,
            source: "WhatsApp Webhook",
            status: LeadStatus.CONTACTED,
          },
        });
      } else if (lead.status === LeadStatus.NEW) {
        lead = await tx.lead.update({
          where: { id: lead.id },
          data: { status: LeadStatus.CONTACTED },
        });
      }

      // 2. Get or create Conversation
      let conversation = await tx.conversation.findUnique({
        where: { leadId: lead.id },
      });

      if (!conversation) {
        conversation = await tx.conversation.create({
          data: {
            clientId: config.clientId,
            leadId: lead.id,
            status: ConversationStatus.OPEN,
          },
        });
      }

      // Check if message was already processed (Meta sometimes retries)
      const existingMsg = await tx.message.findUnique({
        where: { waMessageId },
      });

      if (existingMsg) {
        return { conversation, lead, alreadyProcessed: true };
      }

      // 3. Write incoming Message
      await tx.message.create({
        data: {
          conversationId: conversation.id,
          direction: MessageDirection.IN,
          sender: MessageSender.SYSTEM, // Inbound WhatsApp messages are set to SYSTEM role, avoiding AGENT/AI confusion
          body: bodyText,
          waMessageId,
        },
      });

      // If it is a new lead, write the initial greeting message
      let greetingMsg = null;
      if (isNewLead) {
        const greetingText = (
          config.greetingTemplate ||
          "Hi {name}! Thanks for your interest in {clientName}. How can I help you today?"
        )
          .replace("{name}", contactName)
          .replace("{clientName}", config.client.name);

        greetingMsg = await tx.message.create({
          data: {
            conversationId: conversation.id,
            direction: MessageDirection.OUT,
            sender: MessageSender.SYSTEM,
            body: greetingText,
          },
        });
      }

      // 4. Update Conversation timestamp
      await tx.conversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: new Date() },
      });

      return {
        conversation,
        lead,
        alreadyProcessed: false,
        bodyText,
        greetingMsg,
      };
    });

    if (result.alreadyProcessed) {
      console.log(`ℹ️ Message ${waMessageId} already processed. Skipping.`);
      return NextResponse.json({ ok: true });
    }

    const { queueOutboundMessage, queueAIReply } =
      await import("@/lib/queues/workers");

    // If we have a greeting message, queue it first
    if (result.greetingMsg) {
      console.log(
        `✉️ Queuing automated greeting template for new lead: ${result.lead.phone}`,
      );
      await queueOutboundMessage(
        config.clientId,
        result.lead.phone,
        result.greetingMsg.body,
        result.greetingMsg.id,
      );
    }

    // 5. If conversation is OPEN (handled by AI), queue AI reply job
    if (
      result.conversation.status === ConversationStatus.OPEN &&
      config.client.aiEnabled
    ) {
      await queueAIReply(result.conversation.id, result.bodyText || "");
    } else {
      console.log(
        `ℹ️ Conversation ${result.conversation.id} is in HUMAN mode or client AI is disabled. Skipping auto-reply.`,
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("❌ Inbound Webhook Handler Failed:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
