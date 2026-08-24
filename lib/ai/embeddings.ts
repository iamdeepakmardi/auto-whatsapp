// lib/ai/embeddings.ts
import * as dotenv from "dotenv";
import * as path from "path";
import { edgeCache } from "../cache";

// Load env just in case it is called in independent script context
dotenv.config({ path: path.join(process.cwd(), ".env") });

const HF_API_KEY = process.env.HUGGINGFACE_API_KEY;
const HF_MODEL = process.env.HUGGINGFACE_MODEL || "BAAI/bge-small-en-v1.5";

/**
 * Generates a 384-dimensional vector embedding for a given text using HuggingFace Inference API.
 * Uses in-memory caching to avoid redundant API calls for duplicate queries.
 */
export async function getEmbedding(text: string): Promise<number[]> {
  if (!HF_API_KEY) {
    console.error("❌ HUGGINGFACE_API_KEY is not set in environment variables");
    throw new Error("HuggingFace API Key missing");
  }

  // Preprocess text: remove line breaks, clean spacing
  const cleanedText = text.replace(/\n/g, " ").trim();
  const cacheKey = `embedding:${HF_MODEL}:${cleanedText}`;

  return edgeCache.getOrSet(
    cacheKey,
    async () => {
      const url = `https://router.huggingface.co/hf-inference/models/${HF_MODEL}`;

      try {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${HF_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ inputs: cleanedText }),
        });

        const data = await response.json();

        if (!response.ok) {
          console.error(
            `[HuggingFace API Error] Status ${response.status}:`,
            JSON.stringify(data),
          );
          throw new Error(
            data.error || "Failed to compute embedding via HuggingFace",
          );
        }

        // HuggingFace returns an array of numbers (the embedding vector)
        if (Array.isArray(data)) {
          return data as number[];
        }

        throw new Error(
          "Invalid response structure from HuggingFace embeddings API",
        );
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        console.error(`❌ getEmbedding failed: ${err.message}`);
        throw error;
      }
    },
    { ttl: 86400, tags: ["embeddings"] }, // 24-hour cache
  );
}

/**
 * Constructs high-density searchable text combining structured attributes with description.
 * This guarantees the 384-dim vector captures location, BHK, property type, price, and specs.
 */
export function buildPropertyEmbeddingText(data: {
  title: string;
  content: string;
  propertyType?: string | null;
  location?: string | null;
  city?: string | null;
  bhk?: number[];
  priceDisplay?: string | null;
  status?: string | null;
  metadata?: Record<string, unknown> | null;
}): string {
  const parts: string[] = [];

  parts.push(`Property: ${data.title}`);

  if (data.propertyType) {
    parts.push(`Type: ${data.propertyType}`);
  }

  if (data.bhk && data.bhk.length > 0) {
    parts.push(`Configurations: ${data.bhk.map((b) => `${b} BHK / ${b} Bedroom`).join(", ")}`);
  }

  if (data.location || data.city) {
    const loc = [data.location, data.city].filter(Boolean).join(", ");
    parts.push(`Location: ${loc}`);
  }

  if (data.priceDisplay) {
    parts.push(`Price: ${data.priceDisplay}`);
  }

  if (data.status) {
    parts.push(`Status: ${data.status.replace(/_/g, " ")}`);
  }

  if (data.metadata) {
    if (Array.isArray(data.metadata.amenities) && data.metadata.amenities.length > 0) {
      parts.push(`Amenities: ${data.metadata.amenities.join(", ")}`);
    }
  }

  if (data.content) {
    parts.push(`Details: ${data.content}`);
  }

  return parts.join(" | ");
}

