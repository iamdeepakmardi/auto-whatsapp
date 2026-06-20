// lib/ai/retrieval.ts
import { prisma } from "../db";
import { getEmbedding } from "./embeddings";

interface RetrievalResult {
  id: string;
  title: string;
  content: string;
  imageUrls: string[];
  videoUrls: string[];
  similarity: number;
}

/**
 * Executes vector search against the client's knowledge base using pgvector.
 * Returns retrieved text segments formatted as a context block.
 */
export async function retrieveRelevantContext(
  clientId: string,
  queryText: string,
  limit = 3,
): Promise<string> {
  try {
    console.log(`🔍 Querying Knowledge Base for client: ${clientId}...`);

    // 1. Compute query vector
    const queryVector = await getEmbedding(queryText);

    // Convert array of floats to PostgreSQL vector format string: '[0.123, 0.456, ...]'
    const vectorString = `[${queryVector.join(",")}]`;

    // 2. Perform Cosine Similarity vector query on pgvector
    // Cosine Distance is <=> , so Cosine Similarity is: 1 - (embedding <=> query_vector)
    const results = await prisma.$queryRawUnsafe<RetrievalResult[]>(
      `
      SELECT 
        id, 
        title, 
        content, 
        "imageUrls",
        "videoUrls",
        1 - (embedding <=> $1::vector) AS similarity 
      FROM knowledge_base_docs 
      WHERE "clientId" = $2 AND embedding IS NOT NULL
      ORDER BY embedding <=> $1::vector 
      LIMIT $3;
      `,
      vectorString,
      clientId,
      limit,
    );

    console.log(`🔍 Retrieved ${results.length} documents.`);
    results.forEach((r, i) => {
      console.log(
        `   [${i + 1}] Title: "${r.title}" - Similarity: ${(r.similarity * 100).toFixed(1)}%`,
      );
    });

    // 3. Filter by similarity threshold (e.g. 0.40) and join
    const contextSegments = results
      .filter((r) => r.similarity > 0.4)
      .map((r) => {
        let docStr = `Document Title: ${r.title}\nContent:\n${r.content}`;
        if (r.imageUrls && r.imageUrls.length > 0) {
          r.imageUrls.forEach((url) => {
            docStr += `\nImage URL: ${url}`;
          });
        }
        if (r.videoUrls && r.videoUrls.length > 0) {
          r.videoUrls.forEach((url) => {
            docStr += `\nVideo URL: ${url}`;
          });
        }
        return docStr;
      })
      .join("\n\n---\n\n");

    return contextSegments;
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(`❌ retrieveRelevantContext failed: ${error.message}`);
    return ""; // Return empty context so fallback conversational answers can be returned
  }
}
