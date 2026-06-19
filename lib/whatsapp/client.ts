// lib/whatsapp/client.ts
import { prisma } from "../db";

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

/**
 * Sends a WhatsApp message via Meta Cloud API using the client's WhatsApp config.
 */
export async function sendWhatsAppMessage(
  clientId: string,
  toPhone: string,
  messageText: string,
): Promise<string | null> {
  try {
    // 1. Fetch Client status and WhatsApp configurations
    const client = await prisma.client.findUnique({
      where: { id: clientId },
      include: { whatsAppConfig: true },
    });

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

    // E.164 phone check: remove non-digits (Meta API wants number digits without leading '+' or spaces)
    const normalizedPhone = toPhone.replace(/\D/g, "");

    console.log(
      `📱 Sending WhatsApp to ${normalizedPhone} for client ${client.name}...`,
    );

    const url = `https://graph.facebook.com/v18.0/${config.phoneNumberId}/messages`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: normalizedPhone,
        type: "text",
        text: {
          preview_url: false,
          body: messageText,
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(
        `[WhatsApp API Error] Meta responded with status ${response.status}:`,
        JSON.stringify(data),
      );
      throw new Error(
        data.error?.message || "Failed to send WhatsApp message via Meta",
      );
    }

    const metaRes = data as MetaSendMessageResponse;
    const messageId = metaRes.messages?.[0]?.id || null;
    console.log(
      `✅ WhatsApp successfully delivered via Meta. Msg ID: ${messageId}`,
    );
    return messageId;
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error(`❌ sendWhatsAppMessage failed: ${err.message}`);
    throw error;
  }
}
