// app/api/webhooks/whatsapp/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  LeadStatus,
  ConversationStatus,
  MessageDirection,
  MessageSender,
  Prisma,
} from "@prisma/client";
import { decrypt } from "@/lib/crypto";
import { rateLimit } from "@/lib/rate-limit";
import { edgeCache } from "@/lib/cache";
import {
  downloadMetaMedia,
  transcribeAudio,
  saveInboundMediaToStorage,
} from "@/lib/whatsapp/media";
import crypto from "crypto";

/**
 * Constant-time string equality comparison to prevent timing attacks on HMAC signatures.
 */
function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Compares incoming signature with expected HMAC hex, supporting both raw hex and "sha256=" prefix.
 */
function matchesHmacSignature(providedSig: string, expectedHex: string): boolean {
  const cleanProvided = providedSig.startsWith("sha256=")
    ? providedSig.slice(7)
    : providedSig;
  return timingSafeEqualStr(cleanProvided.toLowerCase(), expectedHex.toLowerCase());
}

/**
 * Compute HMAC-SHA256 using the Web Crypto API (Cloudflare-edge safe).
 */
async function computeHmacSha256(secret: string, body: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(body));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// GET: Verification for Meta & Kapso Webhook setup
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token) {
    // Locate client matching the verification token (webhookSecret) by checking all configs (cached 5m)
    const configs = await edgeCache.getOrSet(
      "whatsapp:all-configs",
      () => prisma.whatsAppConfig.findMany(),
      { ttl: 300, tags: ["whatsapp:configs"] },
    );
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

  // If no hub.mode/token (e.g. Kapso ping or general healthcheck), return 200 OK
  if (!mode && !token) {
    return new Response("WhatsApp webhook endpoint active", { status: 200 });
  }

  console.warn(
    "❌ Webhook verification failed. Invalid subscribe mode or verify token.",
  );
  return new Response("Forbidden", { status: 403 });
}

// POST: Handles incoming WhatsApp messages from Kapso & Meta
export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for") || "webhook-client";
    const rl = rateLimit(`webhook:${ip}`, { limit: 120, windowSeconds: 60 });
    if (!rl.success) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const rawBody = await request.text();
    const metaSignature = request.headers.get("x-hub-signature-256");
    const kapsoSignature =
      request.headers.get("x-webhook-signature") ||
      request.headers.get("X-Webhook-Signature");

    const signature = metaSignature || kapsoSignature;

    if (!signature) {
      console.warn(
        "⚠️ Missing x-hub-signature-256 or x-webhook-signature header. Request unauthenticated.",
      );
      return new Response("Unauthorized", { status: 401 });
    }

    const payload = JSON.parse(rawBody);

    // Get metadata phone number id to resolve target tenant client
    // Supports both Meta raw payload and Kapso forwarded formats
    const value = payload?.entry?.[0]?.changes?.[0]?.value;
    const phoneNumberId =
      value?.metadata?.phone_number_id ||
      payload?.phone_number_id ||
      payload?.conversation?.phone_number_id;

    if (!phoneNumberId) {
      // Not a message event we parse, return 200 to acknowledge receipt
      return NextResponse.json({ ok: true });
    }

    const config = await edgeCache.getOrSet(
      `whatsapp:config:${phoneNumberId}`,
      () =>
        prisma.whatsAppConfig.findFirst({
          where: { phoneNumberId },
          include: { client: true },
        }),
      { ttl: 300, tags: [`whatsapp:${phoneNumberId}`] },
    );

    if (!config || !config.client.isActive) {
      console.warn(
        `⚠️ Received message for unconfigured or inactive WhatsApp number: ${phoneNumberId}`,
      );
      return NextResponse.json({ ok: true }); // Acknowledge to prevent webhook retries
    }

    // Decrypt the webhook secret
    const decryptedWebhookSecret = decrypt(config.webhookSecret);

    // Primary check: Verify HMAC-SHA256 against the client's webhook secret
    const expectedHex = await computeHmacSha256(decryptedWebhookSecret, rawBody);
    let isSignatureValid = matchesHmacSignature(signature, expectedHex);

    if (!isSignatureValid) {
      // Secondary check: Global Kapso Webhook Secret (if configured in env)
      const kapsoWebhookSecret = process.env.KAPSO_WEBHOOK_SECRET;
      if (kapsoWebhookSecret) {
        const kapsoHex = await computeHmacSha256(kapsoWebhookSecret, rawBody);
        isSignatureValid = matchesHmacSignature(signature, kapsoHex);
      }
    }

    if (!isSignatureValid) {
      // Fallback: Verify against the global Meta App Secret (if configured)
      const metaAppSecret = process.env.META_APP_SECRET;
      if (metaAppSecret) {
        const metaHex = await computeHmacSha256(metaAppSecret, rawBody);
        isSignatureValid = matchesHmacSignature(signature, metaHex);
      }
    }

    if (!isSignatureValid) {
      console.warn(
        `⚠️ Webhook signature validation failed for phoneNumberId ${phoneNumberId}. Rejecting request.`,
      );
      // Return 200 to prevent provider from indefinitely retrying with bad signatures,
      // but do NOT process the unverified payload.
      return NextResponse.json({ ok: true });
    }

    // Handle Meta delivery/read status updates and persist them to Message records
    if (value?.statuses && Array.isArray(value.statuses)) {
      for (const statusUpdate of value.statuses) {
        const { id: msgWaId, status: msgStatus, timestamp: msgTs } = statusUpdate;
        if (!msgWaId || !msgStatus) continue;

        const updateTime = msgTs ? new Date(parseInt(msgTs) * 1000) : new Date();

        try {
          if (msgStatus === "delivered") {
            await prisma.message.updateMany({
              where: { waMessageId: msgWaId, deliveredAt: null },
              data: { deliveredAt: updateTime },
            });
          } else if (msgStatus === "read") {
            await prisma.message.updateMany({
              where: { waMessageId: msgWaId },
              data: { isRead: true, readAt: updateTime },
            });
          }
          console.log(`📬 Status update — waMessageId: ${msgWaId}, status: ${msgStatus}`);
        } catch (statusErr) {
          console.error(`Failed to update message status for ${msgWaId}:`, statusErr);
        }
      }
      // If this was a pure status-only webhook (no message body), ack and return
      if (!value?.messages) {
        return NextResponse.json({ ok: true });
      }
    }

    const message = value?.messages?.[0];
    if (!message) {
      return NextResponse.json({ ok: true });
    }

    const fromPhone = "+" + message.from; // Normalized to E.164
    const waMessageId = message.id;
    const decryptedAccessToken = decrypt(config.accessToken);

    let bodyText = "";
    let queryForAI = "";
    let buttonReplyId: string | null = null;
    let buttonReplyTitle: string | null = null;
    let inboundMediaUrl: string | null = null;
    let inboundMediaType: string | null = null;

    if (message.type === "text") {
      bodyText = message.text?.body || "";
      queryForAI = bodyText;
    } else if (message.type === "interactive") {
      const interactive = message.interactive;
      if (interactive?.type === "button_reply") {
        buttonReplyId = interactive.button_reply?.id || null;
        buttonReplyTitle = interactive.button_reply?.title || "";
        if (buttonReplyId && buttonReplyId.startsWith("book_slot:")) {
          bodyText = `[Selected Booking Slot: ${buttonReplyTitle}]`;
          queryForAI = bodyText;
        } else {
          bodyText = buttonReplyTitle || "Selected option";
          queryForAI = buttonReplyTitle || "Selected option";
        }
      } else if (interactive?.type === "list_reply") {
        buttonReplyId = interactive.list_reply?.id || null;
        buttonReplyTitle = interactive.list_reply?.title || "";
        bodyText = buttonReplyTitle || "Selected menu option";
        queryForAI = buttonReplyTitle || "Selected menu option";
      } else {
        return NextResponse.json({ ok: true });
      }
    } else if (message.type === "audio") {
      const audioId = message.audio?.id;
      if (audioId) {
        try {
          const { buffer, mimeType } = await downloadMetaMedia(
            audioId,
            decryptedAccessToken,
          );
          const savedUrl = await saveInboundMediaToStorage(
            config.clientId,
            buffer,
            mimeType,
            "voice",
          );
          const transcribed = await transcribeAudio(buffer, mimeType);
          inboundMediaUrl = savedUrl;
          inboundMediaType = "audio";
          bodyText = transcribed
            ? `🎙️ ${transcribed}`
            : "🎙️ [Voice note received]";
          queryForAI = transcribed || "Hello";
          console.log(
            `🎙️ Successfully transcribed incoming WhatsApp voice note: "${transcribed}"`,
          );
        } catch (err) {
          console.error("Failed to process incoming audio note:", err);
          bodyText = "🎙️ [Voice note received]";
        }
      }
    } else if (message.type === "image") {
      const imgId = message.image?.id;
      const caption = message.image?.caption || "";
      if (imgId) {
        try {
          const { buffer, mimeType } = await downloadMetaMedia(
            imgId,
            decryptedAccessToken,
          );
          const savedUrl = await saveInboundMediaToStorage(
            config.clientId,
            buffer,
            mimeType,
            "image",
          );
          inboundMediaUrl = savedUrl;
          inboundMediaType = "image";
          bodyText = caption ? `📷 ${caption}` : "📷 [Photo received]";
          queryForAI = caption || "I have sent a photo of the property.";
        } catch (err) {
          console.error("Failed to process incoming image:", err);
          bodyText = caption || "📷 [Photo received]";
        }
      }
    } else if (message.type === "document") {
      const docId = message.document?.id;
      const filename = message.document?.filename || "document";
      const caption = message.document?.caption || "";
      if (docId) {
        try {
          const { buffer, mimeType } = await downloadMetaMedia(
            docId,
            decryptedAccessToken,
          );
          const savedUrl = await saveInboundMediaToStorage(
            config.clientId,
            buffer,
            mimeType,
            "doc",
          );
          inboundMediaUrl = savedUrl;
          inboundMediaType = "document";
          bodyText = caption
            ? `📄 [Doc ${filename}]: ${caption}`
            : `📄 [Document: ${filename}]`;
          queryForAI = caption || `I have attached a document: ${filename}`;
        } catch (err) {
          console.error("Failed to process incoming document:", err);
          bodyText = `📄 [Document: ${filename}]`;
        }
      }
    } else {
      // Ignored unsupported message type
      return NextResponse.json({ ok: true });
    }

    // Get referral object if lead came via standard Facebook click-to-WhatsApp ad
    const referral = message.referral;

    // Extract property reference from text or referral if present
    let detectedPropertyRef: string | null = null;
    const refMatch = bodyText.match(/(?:ref|property id|property code|code)\s*[:#-]?\s*([a-zA-Z0-9_\-\.]+)/i) ||
                     bodyText.match(/\[(PROP-[a-zA-Z0-9_\-]+)\]/i);
    if (refMatch && refMatch[1]) {
      detectedPropertyRef = refMatch[1].trim();
    } else if (referral?.headline) {
      detectedPropertyRef = referral.headline.trim();
    }

    // Get profile contact name if any
    const contactName =
      payload?.entry?.[0]?.changes?.[0]?.value?.contacts?.[0]?.profile?.name ||
      fromPhone;

    // Atomically find/create lead + conversation and write message
    const result = await prisma.$transaction(async (tx) => {
      // 0. Resolve matching property document if reference detected
      let matchedPropertyDoc = null;
      if (detectedPropertyRef) {
        matchedPropertyDoc = await tx.knowledgeBaseDoc.findFirst({
          where: {
            clientId: config.clientId,
            OR: [
              { id: detectedPropertyRef },
              { propertyCode: detectedPropertyRef },
              { propertyCode: { equals: detectedPropertyRef, mode: "insensitive" } },
              { title: { contains: detectedPropertyRef, mode: "insensitive" } },
            ],
          },
        });
      }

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
      let notesUpdate = undefined;
      let metadataUpdate: Prisma.InputJsonValue | undefined = undefined;

      if (referral) {
        metadataUpdate = {
          referral: {
            headline: referral.headline || null,
            body: referral.body || null,
            sourceUrl: referral.source_url || null,
            sourceId: referral.source_id || null,
            sourceType: referral.source_type || null,
          },
        };
        notesUpdate = `Interested in property via Meta Ad: ${referral.headline || "Untitled Ad"} - ${referral.body || ""}`;
      } else if (matchedPropertyDoc) {
        notesUpdate = `Interested in property: ${matchedPropertyDoc.title} (${matchedPropertyDoc.propertyCode || matchedPropertyDoc.id})`;
        metadataUpdate = {
          propertyInterest: {
            id: matchedPropertyDoc.id,
            title: matchedPropertyDoc.title,
            propertyCode: matchedPropertyDoc.propertyCode || null,
          },
        };
      }

      if (!lead) {
        isNewLead = true;
        lead = await tx.lead.create({
          data: {
            clientId: config.clientId,
            name: contactName,
            phone: fromPhone,
            source: referral ? "Meta Click-to-WhatsApp Ad" : matchedPropertyDoc ? "Property Ad Link" : "WhatsApp Webhook",
            status: LeadStatus.CONTACTED,
            metadata: metadataUpdate,
            notes: notesUpdate,
          },
        });
      } else {
        const dataToUpdate: Prisma.LeadUpdateInput = {};
        if (lead.status === LeadStatus.NEW) {
          dataToUpdate.status = LeadStatus.CONTACTED;
        }
        if (notesUpdate && (!lead.notes || referral || matchedPropertyDoc)) {
          dataToUpdate.notes = notesUpdate;
        }
        if (metadataUpdate) {
          dataToUpdate.metadata = metadataUpdate;
        }

        if (Object.keys(dataToUpdate).length > 0) {
          lead = await tx.lead.update({
            where: { id: lead.id },
            data: dataToUpdate,
          });
        }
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
            activePropertyId: matchedPropertyDoc ? matchedPropertyDoc.id : null,
          },
        });
      } else {
        const convoUpdates: Prisma.ConversationUpdateInput = {};
        // If conversation was previously closed, automatically reopen it on new lead message
        if (conversation.status === ConversationStatus.CLOSED) {
          convoUpdates.status = ConversationStatus.OPEN;
        }
        if (matchedPropertyDoc && conversation.activePropertyId !== matchedPropertyDoc.id) {
          convoUpdates.activeProperty = { connect: { id: matchedPropertyDoc.id } };
        }

        if (Object.keys(convoUpdates).length > 0) {
          conversation = await tx.conversation.update({
            where: { id: conversation.id },
            data: convoUpdates,
          });
        }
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
          sender: MessageSender.SYSTEM,
          body: bodyText,
          waMessageId,
          mediaUrl: inboundMediaUrl,
          mediaType: inboundMediaType,
        },
      });

      // If it is a new lead, write the initial greeting message
      let greetingMsg = null;
      if (isNewLead) {
        const greetingText = (
          config.greetingTemplate ||
          "🌟 Welcome to {clientName}! 🌟\n\nHi {name}, I'm {agentName}, your dedicated property assistant. I'm excited to help you find your dream home or next investment! 🏠✨\n\nHow can I help you today? Are you looking for property details, pricing, or booking a site visit?"
        )
          .replace("{name}", contactName)
          .replace("{clientName}", config.client.name)
          .replace("{agentName}", config.client.agentName || "Alex");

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
        queryForAI,
        greetingMsg,
      };
    });

    if (result.alreadyProcessed) {
      console.log(`ℹ️ Message ${waMessageId} already processed. Skipping.`);
      return NextResponse.json({ ok: true });
    }

    const { queueOutboundMessage, queueAIReply } =
      await import("@/lib/queues/workers");

    // If we have a greeting message, queue it first with 3 interactive starter buttons
    if (result.greetingMsg) {
      console.log(
        `✉️ Queuing automated greeting template for new lead: ${result.lead.phone}`,
      );
      const starterButtons = [
        { id: "welcome_btn_explore", title: "🏢 Explore Projects" },
        { id: "welcome_btn_visit", title: "📅 Book Site Visit" },
        { id: "welcome_btn_agent", title: "👤 Speak to Agent" },
      ];

      await queueOutboundMessage(
        config.clientId,
        result.lead.phone,
        result.greetingMsg.body,
        result.greetingMsg.id,
        null,
        null,
        starterButtons,
      );

      // Return immediately so new lead receives the welcoming onboarding experience
      // without concurrent AI reply race conditions.
      console.log(`ℹ️ Initial greeting sent to new lead ${result.lead.phone}. Awaiting user reply.`);
      return NextResponse.json({ ok: true });
    }

    // Intercept slot booking click
    if (buttonReplyId && buttonReplyId.startsWith("book_slot:")) {
      console.log(
        `📅 Webhook intercepted slot booking request: ${buttonReplyId}`,
      );
      try {
        const datetimeStr = buttonReplyId.replace("book_slot:", "");
        const bookingTime = new Date(datetimeStr);
        if (isNaN(bookingTime.getTime())) {
          throw new Error(
            `Invalid date string in buttonReplyId: ${datetimeStr}`,
          );
        }

        const { createCalendarEvent } =
          await import("@/lib/calendar/google-calendar");
        const createdEvent = await createCalendarEvent({
          clientId: config.clientId,
          leadName: result.lead.name,
          leadEmail: result.lead.email,
          conversationId: result.conversation.id,
          leadId: result.lead.id,
          startTime: bookingTime,
        });

        const formattedDate = bookingTime.toLocaleString("en-IN", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });

        const confirmationText = `✅ Meeting Confirmed!\n📅 ${formattedDate}${
          createdEvent.meetingLink
            ? `\n🔗 Join: ${createdEvent.meetingLink}`
            : ""
        }\n\nYou'll receive a calendar invitation shortly.`;

        const replyMsg = await prisma.message.create({
          data: {
            conversationId: result.conversation.id,
            direction: MessageDirection.OUT,
            sender: MessageSender.SYSTEM,
            body: confirmationText,
          },
        });

        await queueOutboundMessage(
          config.clientId,
          result.lead.phone,
          confirmationText,
          replyMsg.id,
        );
      } catch (err) {
        console.error(
          "❌ Failed to book slot from interactive button click:",
          err,
        );
        const fallbackText =
          "Sorry, we had an issue scheduling that slot automatically. A representative will contact you shortly to confirm your booking.";
        const fallbackMsg = await prisma.message.create({
          data: {
            conversationId: result.conversation.id,
            direction: MessageDirection.OUT,
            sender: MessageSender.SYSTEM,
            body: fallbackText,
          },
        });
        await queueOutboundMessage(
          config.clientId,
          result.lead.phone,
          fallbackText,
          fallbackMsg.id,
        );
      }
      return NextResponse.json({ ok: true });
    }

    // 5. If conversation is OPEN (handled by AI), process AI reply directly for instant response
    if (
      result.conversation.status === ConversationStatus.OPEN &&
      config.client.aiEnabled
    ) {
      const incomingPrompt = result.queryForAI || result.bodyText || "";
      try {
        console.log(
          `⚡ [Webhook Inbound] Executing instant AI reply for conversation ${result.conversation.id}...`,
        );
        const { processAIReply } = await import("@/app/api/jobs/ai-reply/route");
        await processAIReply({
          conversationId: result.conversation.id,
          incomingMessage: incomingPrompt,
        });
      } catch (directAiErr) {
        console.error(
          "⚠️ [Webhook Inbound] Direct AI reply processing failed, falling back to QStash queue:",
          directAiErr,
        );
        await queueAIReply(result.conversation.id, incomingPrompt);
      }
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
