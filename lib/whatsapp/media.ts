// lib/whatsapp/media.ts
import { getAIGatewayEndpoint, getAIGatewayHeaders } from "@/lib/ai/gateway";
import { uploadMediaFile } from "@/lib/storage";
import { getWhatsAppBaseUrl } from "./client";

/**
 * Retrieves the direct download URL for a WhatsApp media ID and downloads its binary buffer.
 * Compatible with both Kapso and Meta Cloud API.
 */
export async function downloadMetaMedia(
  mediaId: string,
  accessToken: string,
): Promise<{ buffer: Buffer; mimeType: string }> {
  // 1. Get direct media download URL from WhatsApp provider
  const baseUrl = getWhatsAppBaseUrl();
  const mediaEndpoint = `${baseUrl}/${mediaId}`;
  const authHeaders: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    "X-API-Key": accessToken,
  };

  const infoRes = await fetch(mediaEndpoint, {
    headers: authHeaders,
  });

  if (!infoRes.ok) {
    throw new Error(
      `Failed to retrieve media URL from WhatsApp provider: ${infoRes.statusText}`,
    );
  }

  const infoData = await infoRes.json();
  const directUrl = infoData.url || infoData.download_url;
  const mimeType = infoData.mime_type || "application/octet-stream";

  if (!directUrl) {
    throw new Error("No download URL returned from WhatsApp provider API");
  }

  // 2. Fetch media binary with auth header
  const fileRes = await fetch(directUrl, {
    headers: authHeaders,
  });

  if (!fileRes.ok) {
    throw new Error(
      `Failed to download media binary from WhatsApp provider: ${fileRes.statusText}`,
    );
  }

  const arrayBuffer = await fileRes.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    mimeType,
  };
}

/**
 * Transcribes audio buffer using Groq Whisper API (whisper-large-v3)
 * routed through Cloudflare AI Gateway when configured.
 */
export async function transcribeAudio(
  audioBuffer: Buffer,
  mimeType = "audio/ogg",
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.warn("⚠️ GROQ_API_KEY missing. Audio transcription skipped.");
    return "";
  }

  try {
    const formData = new FormData();
    const blob = new Blob([new Uint8Array(audioBuffer)], { type: mimeType });
    formData.append("file", blob, "voice_note.ogg");
    formData.append("model", "whisper-large-v3");

    const url = getAIGatewayEndpoint("groq", "/audio/transcriptions");
    const aiGatewayHeaders = getAIGatewayHeaders();

    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        ...aiGatewayHeaders,
      },
      body: formData,
    });

    if (!res.ok) {
      const errBody = await res.text();
      console.error(`[Whisper API Error] Status ${res.status}:`, errBody);
      return "";
    }

    const data = await res.json();
    return (data.text || "").trim();
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("❌ Audio transcription failed:", error.message);
    return "";
  }
}

/**
 * Saves inbound file buffer to Cloudflare R2 / Supabase Storage and returns its public URL.
 */
export async function saveInboundMediaToStorage(
  clientId: string,
  buffer: Buffer,
  mimeType: string,
  prefix = "inbound",
): Promise<string | null> {
  try {
    const ext = mimeType.split("/")[1]?.split(";")[0] || "bin";
    const fileName = `inbound-${clientId}-${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${ext}`;

    const result = await uploadMediaFile({
      buffer,
      fileName,
      mimeType,
      bucketName: "kb-media",
    });

    return result.url;
  } catch (err) {
    console.error("⚠️ Error saving inbound media:", err);
    return null;
  }
}

