// lib/storage/index.ts
import { supabase } from "@/lib/supabase";

export interface UploadOptions {
  buffer: Buffer | Uint8Array;
  fileName: string;
  mimeType: string;
  bucketName?: string;
}

export interface UploadResult {
  url: string;
  provider: "cloudflare_r2" | "supabase";
  key: string;
}

/**
 * Returns the Cloudflare Worker execution context bindings if available.
 */
function getWorkerBindings(): Record<string, unknown> | null {
  try {
    if (
      typeof navigator === "object" &&
      navigator !== null &&
      navigator.userAgent === "Cloudflare-Workers"
    ) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { getCloudflareContext } = require("@opennextjs/cloudflare");
      const ctx = getCloudflareContext?.({ async: false });
      return (ctx?.env as Record<string, unknown>) || null;
    }
  } catch {
    // Non-worker environment
  }
  return null;
}

/**
 * Unified storage engine supporting Cloudflare R2 (zero egress fees)
 * with seamless fallback to Supabase Storage.
 */
export async function uploadMediaFile({
  buffer,
  fileName,
  mimeType,
  bucketName = "kb-media",
}: UploadOptions): Promise<UploadResult> {
  const env = getWorkerBindings();
  const r2Bucket = (env?.R2_BUCKET || env?.MEDIA_BUCKET) as
    | {
        put: (
          key: string,
          value: Buffer | Uint8Array,
          options?: { httpMetadata?: { contentType?: string } },
        ) => Promise<unknown>;
      }
    | undefined;

  const r2PublicUrl = process.env.CLOUDFLARE_R2_PUBLIC_URL;

  // 1. Try Cloudflare R2 if binding is present in Worker runtime
  if (r2Bucket && typeof r2Bucket.put === "function" && r2PublicUrl) {
    try {
      await r2Bucket.put(fileName, buffer, {
        httpMetadata: { contentType: mimeType },
      });

      const cleanBase = r2PublicUrl.replace(/\/+$/, "");
      const publicUrl = `${cleanBase}/${fileName}`;

      return {
        url: publicUrl,
        provider: "cloudflare_r2",
        key: fileName,
      };
    } catch (r2Error) {
      console.warn(
        "⚠️ Cloudflare R2 upload failed, falling back to Supabase:",
        r2Error,
      );
    }
  }

  // 2. Fallback to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from(bucketName)
    .upload(fileName, buffer, {
      contentType: mimeType,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Storage upload failed: ${uploadError.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from(bucketName)
    .getPublicUrl(fileName);

  return {
    url: publicUrlData.publicUrl,
    provider: "supabase",
    key: fileName,
  };
}

/**
 * Deletes a file from storage.
 */
export async function deleteMediaFile(
  fileName: string,
  bucketName = "kb-media",
): Promise<boolean> {
  const env = getWorkerBindings();
  const r2Bucket = (env?.R2_BUCKET || env?.MEDIA_BUCKET) as
    | { delete: (key: string) => Promise<unknown> }
    | undefined;

  if (r2Bucket && typeof r2Bucket.delete === "function") {
    try {
      await r2Bucket.delete(fileName);
      return true;
    } catch (err) {
      console.warn("⚠️ R2 deletion failed:", err);
    }
  }

  try {
    const { error } = await supabase.storage.from(bucketName).remove([fileName]);
    return !error;
  } catch {
    return false;
  }
}
