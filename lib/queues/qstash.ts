// lib/queues/qstash.ts
import { Client, Receiver } from "@upstash/qstash";
import { NextRequest } from "next/server";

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

export function getInternalJobSecret(): string {
  return (
    process.env.INTERNAL_JOB_SECRET ||
    process.env.CRON_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    "internal-dev-job-auth-fallback-secret"
  );
}

/**
 * Validates that an incoming background job invocation originated either from
 * an authenticated Upstash QStash webhook (using cryptographic signature) or
 * an internal direct caller presenting a valid Bearer token.
 */
export async function verifyJobAuth(
  request: NextRequest,
  rawBody: string,
): Promise<boolean> {
  // 1. Check Upstash QStash signature if header is present
  const upstashSig = request.headers.get("upstash-signature");
  const currentKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
  const nextKey = process.env.QSTASH_NEXT_SIGNING_KEY;

  if (upstashSig && currentKey) {
    try {
      const receiver = new Receiver({
        currentSigningKey: currentKey,
        nextSigningKey: nextKey || currentKey,
      });
      const isValid = await receiver.verify({
        signature: upstashSig,
        body: rawBody,
      });
      if (isValid) return true;
    } catch (err) {
      console.warn("⚠️ QStash signature verification error:", err);
    }
  }

  // 2. Fallback to internal bearer token
  const authHeader = request.headers.get("authorization");
  const internalSecret = getInternalJobSecret();

  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.replace("Bearer ", "").trim();
    if (token && token === internalSecret) {
      return true;
    }
  }

  return false;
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

  // Local / dev fallback: trigger the job endpoint asynchronously with internal bearer token
  fetch(endpointUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getInternalJobSecret()}`,
    },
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

  // Local / dev fallback: trigger the job endpoint asynchronously with internal bearer token
  fetch(endpointUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getInternalJobSecret()}`,
    },
    body: JSON.stringify(payload),
  }).catch((err) => {
    console.error("[Queue Fallback] Local dispatch error for ai-reply:", err);
  });

  return `local_job_${Date.now()}`;
}
