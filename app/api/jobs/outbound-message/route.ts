// app/api/jobs/outbound-message/route.ts
import { NextRequest, NextResponse } from "next/server";
import { sendWhatsAppMessage } from "@/lib/whatsapp/client";
import { prisma } from "@/lib/db";
import { OutboundMessagePayload, verifyJobAuth } from "@/lib/queues/qstash";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const isAuthorized = await verifyJobAuth(request, rawBody);

    if (!isAuthorized) {
      console.warn("⚠️ Unauthorized attempt to trigger /api/jobs/outbound-message");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody) as OutboundMessagePayload;
    const {
      clientId,
      phone,
      body,
      messageId,
      mediaUrl,
      mediaType,
      buttons,
    } = payload;

    console.log(
      `[Job outbound-message] Processing message ID ${messageId} to ${phone} (media: ${mediaType || "none"}, buttons: ${buttons?.length || 0})`,
    );

    const waMessageId = await sendWhatsAppMessage(
      clientId,
      phone,
      body,
      mediaUrl,
      mediaType,
      buttons,
    );

    if (waMessageId && messageId) {
      await prisma.message.update({
        where: { id: messageId },
        data: { waMessageId },
      });
      console.log(
        `[Job outbound-message] Successfully updated message ID ${messageId} with Meta ID ${waMessageId}`,
      );
    }

    return NextResponse.json({ ok: true, waMessageId });
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(`[Job outbound-message] Error sending WhatsApp message:`, error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
