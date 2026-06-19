// lib/ai/embeddings.ts
import * as dotenv from "dotenv";
import * as path from "path";

// Load env just in case it is called in independent script context
dotenv.config({ path: path.join(process.cwd(), ".env") });

const HF_API_KEY = process.env.HUGGINGFACE_API_KEY;
const HF_MODEL =
  process.env.HUGGINGFACE_MODEL || "sentence-transformers/all-MiniLM-L6-v2";

/**
 * Generates a 384-dimensional vector embedding for a given text using HuggingFace Inference API.
 */
export async function getEmbedding(text: string): Promise<number[]> {
  if (!HF_API_KEY) {
    console.error("❌ HUGGINGFACE_API_KEY is not set in environment variables");
    throw new Error("HuggingFace API Key missing");
  }

  // Preprocess text: remove line breaks, clean spacing
  const cleanedText = text.replace(/\n/g, " ").trim();

  const url = `https://api-inference.huggingface.co/models/${HF_MODEL}`;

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
}
