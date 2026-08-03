// temp/run-send-message.ts
import { sendWhatsAppMessage } from "../lib/whatsapp/client";

async function runTest() {
  const clientId = "cmsavkafg0001mwt78dk74q29"; // Acme Realty ID
  const phone = "+917987600067"; // User's personal number from dashboard
  const body = "This is a direct test of the sendWhatsAppMessage function!";

  try {
    console.log("Calling sendWhatsAppMessage...");
    const res = await sendWhatsAppMessage(clientId, phone, body);
    console.log("Result returned:", res);
  } catch (error) {
    console.error("Function threw an error:", error);
  }
}

runTest();
