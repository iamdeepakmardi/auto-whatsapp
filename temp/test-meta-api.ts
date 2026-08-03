// temp/test-meta-api.ts
import { prisma } from "../lib/db";

async function testSend() {
  const clientId = "cmsavkafg0001mwt78dk74q29"; // Acme Realty ID
  const toPhone = "+917017639087"; // User's phone from screenshot

  const client = await prisma.client.findUnique({
    where: { id: clientId },
    include: { whatsAppConfig: true },
  });

  if (!client || !client.whatsAppConfig) {
    console.error("Client or WhatsApp config not found");
    return;
  }

  const config = client.whatsAppConfig;
  const url = `https://graph.facebook.com/v18.0/${config.phoneNumberId}/messages`;
  
  // Normalize phone
  const normalizedPhone = toPhone.replace(/\D/g, "");

  const bodyPayload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: normalizedPhone,
    type: "text",
    text: {
      preview_url: false,
      body: "Test message from server check.",
    },
  };

  console.log("Sending to Meta Graph API...");
  console.log("URL:", url);
  console.log("Phone:", normalizedPhone);
  console.log("Token length:", config.accessToken.length);
  
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(bodyPayload),
    });

    const data = await response.json();
    console.log("Response Status:", response.status);
    console.log("Response Data:", JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("API Call Failed:", error);
  }
}

testSend();
