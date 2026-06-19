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

// GET: Verification for Meta Webhook setup
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token) {
    // Locate client matching the verification token (webhookSecret)
    const config = await prisma.whatsAppConfig.findFirst({
      where: { webhookSecret: token },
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

    // Verify HMAC SHA256 Signature using client's webhook secret
    const expectedSignature =
      "sha256=" +
      crypto
        .createHmac("sha256", config.webhookSecret)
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

      if (!lead) {
        lead = await tx.lead.create({
          data: {
            clientId: config.clientId,
            name: fromPhone, // Temporary placeholder name
            phone: fromPhone,
            source: "WhatsApp Webhook",
            status: LeadStatus.NEW,
          },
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
      const incomingMessage = await tx.message.create({
        data: {
          conversationId: conversation.id,
          direction: MessageDirection.IN,
          sender: MessageSender.AGENT, // Direction dictates sender, but default Agent/AI handles roles
          body: bodyText,
          waMessageId,
        },
      });

      // 4. Update Conversation timestamp
      await tx.conversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: new Date() },
      });

      return { conversation, lead, alreadyProcessed: false, bodyText };
    });

    if (result.alreadyProcessed) {
      console.log(`ℹ️ Message ${waMessageId} already processed. Skipping.`);
      return NextResponse.json({ ok: true });
    }

    // 5. If conversation is OPEN (handled by AI), queue AI reply job
    if (
      result.conversation.status === ConversationStatus.OPEN &&
      config.client.aiEnabled
    ) {
      const { queueAIReply } = await import("@/lib/queues/workers");
      await queueAIReply(result.conversation.id, result.bodyText || "");
    } else {
      console.log(
        `ℹ️ Conversation ${result.conversation.id} is in HUMAN mode or client AI is disabled. Skipping auto-reply.`,
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error("❌ Inbound Webhook Handler Failed:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
