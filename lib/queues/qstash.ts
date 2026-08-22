// lib/queues/qstash.ts
import { Client } from "@upstash/qstash";

export interface OutboundMessagePayload {
  clientId: string;
  phone: string;
  body: string;
  messageId: string;
  mediaUrl?: string | null;
  mediaType?: "image" | "video" | "document" | null;
  buttons?: Array<{ id: string; title: string }>;
}

export interface AIReplyPayload {
  conversationId: string;
  incomingMessage: string;
}

function getAppBaseUrl(): string {
  const url =
    process.env.APP_URL ||
    process.env.NEXTAUTH_URL ||
    "http://localhost:3000";
  return url.replace(/\/$/, "");
}

function getQStashClient(): Client | null {
  const token = process.env.QSTASH_TOKEN;
  if (!token) return null;
  const baseUrl = process.env.QSTASH_URL;
  return new Client({ token, ...(baseUrl ? { baseUrl } : {}) });
}

export async function queueOutboundMessage(
  clientId: string,
  phone: string,
  body: string,
  messageId: string,
  mediaUrl?: string | null,
  mediaType?: "image" | "video" | "document" | null,
  buttons?: Array<{ id: string; title: string }>,
): Promise<string> {
  const payload: OutboundMessagePayload = {
    clientId,
    phone,
    body,
    messageId,
    mediaUrl,
    mediaType,
    buttons,
  };

  const client = getQStashClient();
  const baseUrl = getAppBaseUrl();
  const endpointUrl = `${baseUrl}/api/jobs/outbound-message`;

  if (client && !baseUrl.includes("localhost")) {
    try {
      const res = await client.publishJSON({
        url: endpointUrl,
        body: payload,
        retries: 3,
      });
      console.log(`[QStash] Queued outbound-message job. MessageId: ${res.messageId}`);
      return res.messageId;
    } catch (err) {
      console.error("[QStash] Failed to publish outbound message, attempting direct dispatch:", err);
    }
  }

  // Local / dev fallback: trigger the job endpoint asynchronously
  fetch(endpointUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch((err) => {
    console.error("[Queue Fallback] Local dispatch error for outbound-message:", err);
  });

  return `local_job_${Date.now()}`;
}

export async function queueAIReply(
  conversationId: string,
  incomingMessage: string,
): Promise<string> {
  const payload: AIReplyPayload = {
    conversationId,
    incomingMessage,
  };

  const client = getQStashClient();
  const baseUrl = getAppBaseUrl();
  const endpointUrl = `${baseUrl}/api/jobs/ai-reply`;

  if (client && !baseUrl.includes("localhost")) {
    try {
      const res = await client.publishJSON({
        url: endpointUrl,
        body: payload,
        retries: 2,
      });
      console.log(`[QStash] Queued ai-reply job. MessageId: ${res.messageId}`);
      return res.messageId;
    } catch (err) {
      console.error("[QStash] Failed to publish ai-reply, attempting direct dispatch:", err);
    }
  }

  // Local / dev fallback: trigger the job endpoint asynchronously
  fetch(endpointUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch((err) => {
    console.error("[Queue Fallback] Local dispatch error for ai-reply:", err);
  });

  return `local_job_${Date.now()}`;
}
