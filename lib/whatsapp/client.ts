// lib/whatsapp/client.ts
import { prisma } from "../db";
import { decrypt } from "../crypto";
import { edgeCache } from "../cache";

interface MetaSendMessageResponse {
  messaging_product: string;
  contacts: Array<{
    input: string;
    wa_id: string;
  }>;
  messages: Array<{
    id: string;
  }>;
}

export interface InteractiveButton {
  id: string;
  title: string;
}

export interface PreloadedClientData {
  name: string;
  isActive: boolean;
  whatsappEnabled: boolean;
  whatsAppConfig: {
    phoneNumberId: string;
    accessToken: string;
  } | null;
}

/**
 * Resolves the base URL for WhatsApp messaging API.
 * Supports Kapso (default/recommended) and direct Meta Cloud API.
 */
export function getWhatsAppBaseUrl(): string {
  if (process.env.WHATSAPP_API_BASE_URL) {
    return process.env.WHATSAPP_API_BASE_URL.replace(/\/+$/, "");
  }
  const provider = (process.env.WHATSAPP_PROVIDER || "kapso").toLowerCase();
  if (provider === "meta") {
    return "https://graph.facebook.com/v18.0";
  }
  return "https://api.kapso.ai/meta/whatsapp/v24.0";
}

/**
 * Sends a WhatsApp message via Kapso or Meta Cloud API using the client's WhatsApp config.
 */
export async function sendWhatsAppMessage(
  clientId: string,
  toPhone: string,
  messageText: string,
  mediaUrl?: string | null,
  mediaType?: "image" | "video" | "document" | null,
  buttons?: InteractiveButton[],
  preloadedClient?: PreloadedClientData | null,
): Promise<string | null> {
  try {
    // 1. Fetch Client status and WhatsApp configurations (cached for 5m if not preloaded)
    const client =
      preloadedClient !== undefined && preloadedClient !== null
        ? preloadedClient
        : await edgeCache.getOrSet(
            `client:whatsapp:${clientId}`,
            () =>
              prisma.client.findUnique({
                where: { id: clientId },
                include: { whatsAppConfig: true },
              }),
            { ttl: 300, tags: [`client:${clientId}`, "whatsapp"] },
          );

    if (!client) {
      console.warn(`[WhatsApp Send] Client ${clientId} not found.`);
      return null;
    }

    if (!client.whatsappEnabled || !client.isActive) {
      console.log(
        `[WhatsApp Send] Sending bypassed. Client "${client.name}" has WhatsApp disabled or account inactive.`,
      );
      return null;
    }

    const config = client.whatsAppConfig;
    if (!config || !config.phoneNumberId || !config.accessToken) {
      console.warn(
        `[WhatsApp Send] Client "${client.name}" lacks valid Meta API credentials.`,
      );
      return null;
    }

    const decryptedAccessToken = decrypt(config.accessToken);

    // E.164 phone check: remove non-digits (Meta API wants number digits without leading '+' or spaces)
    const normalizedPhone = toPhone.replace(/\D/g, "");

    console.log(
      `📱 Sending WhatsApp to ${normalizedPhone} for client ${client.name} (media: ${mediaType || "none"}, buttons: ${buttons?.length || 0})...`,
    );

    const baseUrl = getWhatsAppBaseUrl();
    const url = `${baseUrl}/${config.phoneNumberId}/messages`;
    const requestHeaders: Record<string, string> = {
      Authorization: `Bearer ${decryptedAccessToken}`,
      "X-API-Key": decryptedAccessToken,
      "Content-Type": "application/json",
    };

    let bodyPayload: Record<string, unknown>;

    if (buttons && buttons.length > 0) {
      const sanitizedButtons = buttons
        .slice(0, 3)
        .map((btn, idx) => ({
          type: "reply",
          reply: {
            id: (btn.id || `btn_${idx}`).slice(0, 256),
            title: (btn.title || "Select").trim().slice(0, 20),
          },
        }));

      const trimmedText = messageText?.trim() || "";

      // Meta & Kapso interactive messages strictly enforce a max body length of 1024 characters.
      // If the message is longer, send the full body as a standard text message first,
      // followed by the interactive buttons with a short prompt.
      if (trimmedText.length > 1024) {
        const textRes = await fetch(url, {
          method: "POST",
          headers: requestHeaders,
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: normalizedPhone,
            type: "text",
            text: {
              preview_url: false,
              body: trimmedText.slice(0, 4096),
            },
          }),
        });

        if (!textRes.ok) {
          const textErr = await textRes.json();
          console.error(
            `[WhatsApp API Error] Failed sending long text before buttons:`,
            JSON.stringify(textErr),
          );
        }

        bodyPayload = {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: normalizedPhone,
          type: "interactive",
          interactive: {
            type: "button",
            body: {
              text: "Select an option below:",
            },
            action: {
              buttons: sanitizedButtons,
            },
          },
        };
      } else {
        bodyPayload = {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: normalizedPhone,
          type: "interactive",
          interactive: {
            type: "button",
            body: {
              text: trimmedText || "Please select an option below:",
            },
            action: {
              buttons: sanitizedButtons,
            },
          },
        };
      }
    } else if (mediaUrl && mediaType) {
      const mediaObj = {
        link: mediaUrl,
        ...(messageText ? { caption: messageText.slice(0, 1024) } : {}),
      };

      bodyPayload = {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: normalizedPhone,
        type: mediaType,
        ...(mediaType === "image" ? { image: mediaObj } : {}),
        ...(mediaType === "video" ? { video: mediaObj } : {}),
        ...(mediaType === "document"
          ? { document: { ...mediaObj, filename: "brochure" } }
          : {}),
      };
    } else {
      bodyPayload = {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: normalizedPhone,
        type: "text",
        text: {
          preview_url: false,
          body: (messageText || "").slice(0, 4096),
        },
      };
    }

    const response = await fetch(url, {
      method: "POST",
      headers: requestHeaders,
      body: JSON.stringify(bodyPayload),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(
        `[WhatsApp API Error] Provider responded with status ${response.status}:`,
        JSON.stringify(data),
      );
      const errMsg =
        data.error?.message ||
        data.message ||
        (typeof data.error === "string" ? data.error : null) ||
        "Failed to send WhatsApp message";
      throw new Error(typeof errMsg === "string" ? errMsg : JSON.stringify(errMsg));
    }

    const metaRes = data as MetaSendMessageResponse;
    const messageId = metaRes.messages?.[0]?.id || null;
    console.log(
      `✅ WhatsApp successfully delivered. Msg ID: ${messageId}`,
    );
    return messageId;
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error(`❌ sendWhatsAppMessage failed: ${err.message}`);
    throw error;
  }
}
