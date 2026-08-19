// lib/whatsapp/media.ts
import { supabase } from "@/lib/supabase";

/**
 * Retrieves the direct download URL for a Meta media ID and downloads its binary buffer.
 */
export async function downloadMetaMedia(
  mediaId: string,
  accessToken: string,
): Promise<{ buffer: Buffer; mimeType: string }> {
  // 1. Get direct media download URL from Meta
  const metaMediaUrl = `https://graph.facebook.com/v18.0/${mediaId}`;
  const infoRes = await fetch(metaMediaUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!infoRes.ok) {
    throw new Error(
      `Failed to retrieve media URL from Meta: ${infoRes.statusText}`,
    );
  }

  const infoData = await infoRes.json();
  const directUrl = infoData.url;
  const mimeType = infoData.mime_type || "application/octet-stream";

  if (!directUrl) {
    throw new Error("No download URL returned from Meta Graph API");
  }

  // 2. Fetch media binary with auth header
  const fileRes = await fetch(directUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!fileRes.ok) {
    throw new Error(
      `Failed to download media binary from Meta: ${fileRes.statusText}`,
    );
  }

  const arrayBuffer = await fileRes.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    mimeType,
  };
}

/**
 * Transcribes audio buffer using Groq Whisper API (whisper-large-v3).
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

    const res = await fetch(
      "https://api.groq.com/openai/v1/audio/transcriptions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: formData,
      },
    );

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
 * Saves inbound file buffer to Supabase Storage 'kb-media' bucket and returns its public URL.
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

    const { error: uploadError } = await supabase.storage
      .from("kb-media")
      .upload(fileName, buffer, {
        contentType: mimeType,
        upsert: true,
      });

    if (uploadError) {
      console.error(
        "⚠️ Failed to upload inbound media to Supabase:",
        uploadError.message,
      );
      return null;
    }

    const { data } = supabase.storage.from("kb-media").getPublicUrl(fileName);
    return data.publicUrl || null;
  } catch (err) {
    console.error("⚠️ Error saving inbound media:", err);
    return null;
  }
}
