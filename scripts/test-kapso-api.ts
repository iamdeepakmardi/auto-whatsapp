// scripts/test-kapso-api.ts
/**
 * Standalone verification utility for Kapso (and Meta) WhatsApp Cloud API.
 * 
 * Usage:
 *   npx tsx scripts/test-kapso-api.ts --phone "+919876543210" --key "YOUR_KAPSO_API_KEY" --phoneId "YOUR_PHONE_NUMBER_ID"
 *   OR (to test existing client in DB):
 *   npx tsx scripts/test-kapso-api.ts --slug "acme-realty" --phone "+919876543210"
 */

import { prisma } from "../lib/db";
import { decrypt } from "../lib/crypto";
import { getWhatsAppBaseUrl } from "../lib/whatsapp/client";

function parseArgs() {
  const args = process.argv.slice(2);
  const params: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) {
      const key = args[i].replace(/^--/, "");
      const val = args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : "true";
      params[key] = val;
      if (val !== "true") i++;
    }
  }
  return params;
}

async function run() {
  const args = parseArgs();
  console.log("\n=======================================================");
  console.log("🚀 WhatsApp Cloud API Verification (Kapso / Meta)");
  console.log("=======================================================\n");

  let phoneNumberId = args.phoneId;
  let apiKey = args.key;
  const targetPhone = args.phone;
  const clientSlug = args.slug;

  if (clientSlug) {
    console.log(`🔍 Loading configuration for client slug: "${clientSlug}"...`);
    const client = await prisma.client.findUnique({
      where: { slug: clientSlug },
      include: { whatsAppConfig: true },
    });

    if (!client || !client.whatsAppConfig) {
      console.error(`❌ Client with slug "${clientSlug}" or WhatsApp config not found in DB.`);
      process.exit(1);
    }

    phoneNumberId = client.whatsAppConfig.phoneNumberId;
    apiKey = decrypt(client.whatsAppConfig.accessToken);
    console.log(`✅ Loaded config for client: "${client.name}"`);
  }

  if (!phoneNumberId || !apiKey || !targetPhone) {
    console.error("❌ Missing required parameters!");
    console.log("\nUsage options:");
    console.log('1. Direct credentials:');
    console.log('   npx tsx scripts/test-kapso-api.ts --phone "+91XXXXXXXXXX" --key "YOUR_KEY" --phoneId "YOUR_PHONE_ID"\n');
    console.log('2. Test from DB:');
    console.log('   npx tsx scripts/test-kapso-api.ts --slug "client-slug" --phone "+91XXXXXXXXXX"\n');
    process.exit(1);
  }

  const baseUrl = getWhatsAppBaseUrl();
  const normalizedPhone = targetPhone.replace(/\D/g, "");
  const endpoint = `${baseUrl}/${phoneNumberId}/messages`;

  console.log(`🌐 Base URL:     ${baseUrl}`);
  console.log(`📞 Phone ID:     ${phoneNumberId}`);
  console.log(`📱 Target Phone: ${normalizedPhone}`);
  console.log(`🔑 Key Length:   ${apiKey.length} chars (masked: ${apiKey.slice(0, 4)}...${apiKey.slice(-4)})`);

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: normalizedPhone,
    type: "text",
    text: {
      preview_url: false,
      body: "Hello! This is a test message from your auto-whatsapp integration via Kapso.",
    },
  };

  console.log(`\n⏳ Sending test request to: ${endpoint}...`);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "X-API-Key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const status = res.status;
    const body = await res.json();

    console.log(`\n📬 Response Status: ${status}`);
    console.log("📄 Response Data:", JSON.stringify(body, null, 2));

    if (res.ok) {
      console.log("\n🎉 SUCCESS! Message delivered via WhatsApp API.");
      console.log(`Message ID: ${body.messages?.[0]?.id || "N/A"}`);
    } else {
      console.error("\n❌ API returned an error response.");
      if (status === 401 || status === 403) {
        console.log("💡 Tip: Check if your Kapso Project API Key or Meta Access Token is valid and active.");
      } else if (status === 400) {
        console.log("💡 Tip: Ensure the phone number is in international E.164 digits without '+' and has an active WhatsApp account.");
      }
    }
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error(`\n❌ Network / HTTP Request Failed: ${err.message}`);
  } finally {
    await prisma.$disconnect();
  }
}

run();
