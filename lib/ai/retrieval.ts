// lib/ai/retrieval.ts
import { prisma } from "../db";
import { getEmbedding } from "./embeddings";

export interface RetrievalResult {
  id: string;
  title: string;
  content: string;
  propertyType?: string | null;
  location?: string | null;
  city?: string | null;
  bhk?: number[] | null;
  priceMin?: number | null;
  priceMax?: number | null;
  priceDisplay?: string | null;
  status?: string | null;
  metadata?: Record<string, unknown> | null;
  imageUrls: string[];
  videoUrls: string[];
  similarity: number;
}

export interface RetrievalOptions {
  activePropertyId?: string | null;
  leadNotes?: string | null;
  conversationHistory?: Array<{ direction: string; body: string }>;
  limit?: number;
}

export interface RetrievalResponse {
  context: string;
  matchedDocIds: string[];
  activePropertyId: string | null;
  isDiscoveryMode: boolean;
  suggestedButtons: Array<{ id: string; title: string }>;
}

/**
 * Extracts structured real estate search criteria from natural language queries.
 */
export function extractRealEstateFilters(query: string): {
  bhk?: number;
  maxPrice?: number;
  minPrice?: number;
  propertyType?: string;
  locationKeyword?: string;
  isBroadSearch: boolean;
} {
  const q = query.toLowerCase();

  let bhk: number | undefined;
  const bhkMatch = q.match(/(\d+)\s*(?:bhk|bedroom|bed|br)/i);
  if (bhkMatch) {
    bhk = parseInt(bhkMatch[1], 10);
  }

  let maxPrice: number | undefined;
  let minPrice: number | undefined;

  // "under 1.5 cr", "below 2 crore", "less than 80 lakh", "under 2m", "under 2 million"
  const underMatch = q.match(/(?:under|below|less than|within|upto|up to)\s*(?:₹|rs\.?|inr|\$|£|€)?\s*(\d+(?:\.\d+)?)\s*(cr|crore|l|lac|lakh|m|million|k)?/i);
  if (underMatch) {
    const val = parseFloat(underMatch[1]);
    const unit = (underMatch[2] || "").toLowerCase();
    if (unit.startsWith("cr")) maxPrice = val * 10000000;
    else if (unit.startsWith("l") || unit.startsWith("lac")) maxPrice = val * 100000;
    else if (unit.startsWith("m")) maxPrice = val * 1000000;
    else if (unit.startsWith("k")) maxPrice = val * 1000;
    else if (val > 10000) maxPrice = val;
  }

  // "between 1.5 and 2.5 cr"
  const rangeMatch = q.match(/between\s*(\d+(?:\.\d+)?)\s*(?:and|to|-)\s*(\d+(?:\.\d+)?)\s*(cr|crore|l|lac|lakh|m)?/i);
  if (rangeMatch) {
    const minVal = parseFloat(rangeMatch[1]);
    const maxVal = parseFloat(rangeMatch[2]);
    const unit = (rangeMatch[3] || "").toLowerCase();
    const multiplier = unit.startsWith("cr") ? 10000000 : unit.startsWith("l") ? 100000 : unit.startsWith("m") ? 1000000 : 1;
    minPrice = minVal * multiplier;
    maxPrice = maxVal * multiplier;
  }

  let propertyType: string | undefined;
  if (q.includes("villa") || q.includes("bungalow") || q.includes("mansion") || q.includes("compound")) propertyType = "VILLA";
  else if (q.includes("penthouse")) propertyType = "PENTHOUSE";
  else if (q.includes("apartment") || q.includes("flat") || q.includes("condo")) propertyType = "APARTMENT";
  else if (q.includes("plot") || q.includes("land")) propertyType = "PLOT";
  else if (q.includes("commercial") || q.includes("office") || q.includes("retail")) propertyType = "COMMERCIAL";

  // Location keyword extraction (e.g. "in Whitefield", "in London", "at Bromley")
  let locationKeyword: string | undefined;
  const locMatch = q.match(/(?:in|at|around|near)\s+([a-zA-Z\s]{3,25})(?:[,\.\?]|$)/i);
  if (locMatch) {
    const candidate = locMatch[1].trim();
    // Exclude generic words
    if (!["the city", "my budget", "this area", "the property", "delhi", "bangalore"].includes(candidate.toLowerCase())) {
      locationKeyword = candidate;
    }
  }

  const isBroadSearch =
    q.includes("show me properties") ||
    q.includes("what properties") ||
    q.includes("what do you have") ||
    q.includes("list all") ||
    q.includes("all properties") ||
    q.includes("options") ||
    q.includes("projects") ||
    q.includes("catalog") ||
    q.includes("available properties") ||
    !!bhk ||
    !!maxPrice ||
    !!propertyType;

  return { bhk, maxPrice, minPrice, propertyType, locationKeyword, isBroadSearch };
}

/**
 * Executes hybrid SQL + pgvector search across properties.
 * Handles active property context pinning, multi-property discovery, and deep-dive RAG.
 */
export async function retrieveRelevantContext(
  clientId: string,
  queryText: string,
  options: RetrievalOptions = {},
): Promise<RetrievalResponse> {
  const { activePropertyId, leadNotes, limit = 4 } = options;

  try {
    console.log(`🔍 [Hybrid RAG] Querying Knowledge Base for client ${clientId}... (Query: "${queryText}")`);

    // 1. Check if query or lead notes specifically points to a property
    let currentPinnedPropertyId = activePropertyId || null;

    // Fetch all client property titles & codes for quick lookup (minimal columns for low memory overhead)
    const allPropertiesSummary = await prisma.knowledgeBaseDoc.findMany({
      where: { clientId },
      select: {
        id: true,
        propertyCode: true,
        title: true,
      },
    });

    if (allPropertiesSummary.length === 0) {
      return {
        context: "No properties currently listed in the catalog.",
        matchedDocIds: [],
        activePropertyId: null,
        isDiscoveryMode: false,
        suggestedButtons: [],
      };
    }

    const lowerQuery = queryText.toLowerCase().replace(/[\s\-_]+/g, " ");
    const lowerNotes = (leadNotes || "").toLowerCase();

    // Priority 1: Exact Property Code Match in Query or Lead Notes
    for (const prop of allPropertiesSummary) {
      if (prop.propertyCode) {
        const pCode = prop.propertyCode.toLowerCase();
        if (lowerQuery.includes(pCode) || lowerNotes.includes(pCode)) {
          currentPinnedPropertyId = prop.id;
          console.log(`📌 [Hybrid RAG] Exact property code match: "${prop.propertyCode}" -> Pinning property ${prop.id}`);
          break;
        }
      }
    }

    // Priority 2: Keyword & Core Title Match (Overrides previous pinned property if user asks about a specific new one)
    for (const prop of allPropertiesSummary) {
      const cleanTitle = prop.title.replace(/^the\s+/i, "").trim().toLowerCase();
      const mainPart = cleanTitle.split(/[-–—(\/,|]/)[0].trim();
      const words = mainPart.split(/\s+/).filter((w) => w.length > 2);
      const keyTerm = words[0]; // e.g. "mrbeast", "razor", "sidemen"

      const isTitleMatch =
        (mainPart.length > 3 && lowerQuery.includes(mainPart)) ||
        (keyTerm && (
          lowerQuery.includes(keyTerm) ||
          (keyTerm === "mrbeast" && (lowerQuery.includes("mr beast") || lowerQuery.includes("mrbeast")))
        ));

      if (isTitleMatch) {
        currentPinnedPropertyId = prop.id;
        console.log(`📌 [Hybrid RAG] Direct title match: "${prop.title}" -> Pinning property ${prop.id}`);
        break;
      }
    }

    // Check if query is explicitly asking to view other properties or explore catalog
    const filters = extractRealEstateFilters(queryText);
    const isExplicitUnpinning =
      filters.isBroadSearch ||
      lowerQuery.includes("other properties") ||
      lowerQuery.includes("show all") ||
      lowerQuery.includes("what properties") ||
      lowerQuery.includes("what do you have") ||
      lowerQuery.includes("other projects") ||
      lowerQuery.includes("explore others") ||
      lowerQuery.includes("show other") ||
      lowerQuery.includes("different property");

    if (isExplicitUnpinning) {
      currentPinnedPropertyId = null; // Unpin to allow broad discovery
    }

    // 3. Case A: Active Property Pinned & Lead is asking follow-up on that property
    if (currentPinnedPropertyId && !isExplicitUnpinning) {
      const pinnedDoc = await prisma.knowledgeBaseDoc.findUnique({
        where: { id: currentPinnedPropertyId },
      });

      if (pinnedDoc) {
        console.log(`🎯 [Hybrid RAG] Deep-Dive Mode on Pinned Property: "${pinnedDoc.title}"`);

        let context = `ACTIVE PROPERTY IN FOCUS: "${pinnedDoc.title}"\n`;
        if (pinnedDoc.propertyCode) context += `Property Code / Ref: ${pinnedDoc.propertyCode}\n`;
        if (pinnedDoc.propertyType) context += `Type: ${pinnedDoc.propertyType}\n`;
        if (pinnedDoc.location || pinnedDoc.city) context += `Location: ${[pinnedDoc.location, pinnedDoc.city].filter(Boolean).join(", ")}\n`;
        if (pinnedDoc.bhk && pinnedDoc.bhk.length > 0) context += `Configurations: ${pinnedDoc.bhk.join(", ")} BHK\n`;
        if (pinnedDoc.carpetAreaSqFt) context += `Carpet Area: ${pinnedDoc.carpetAreaSqFt} sq ft\n`;
        if (pinnedDoc.reraId) context += `RERA Registration ID: ${pinnedDoc.reraId}\n`;
        if (pinnedDoc.priceDisplay) context += `Price: ${pinnedDoc.priceDisplay}\n`;
        if (pinnedDoc.status) context += `Status: ${pinnedDoc.status.replace(/_/g, " ")}\n`;
        context += `\nFull Specifications & Details:\n${pinnedDoc.content}`;

        if (pinnedDoc.imageUrls && pinnedDoc.imageUrls.length > 0) {
          pinnedDoc.imageUrls.forEach((url) => {
            context += `\nImage URL: ${url}`;
          });
        }
        if (pinnedDoc.videoUrls && pinnedDoc.videoUrls.length > 0) {
          pinnedDoc.videoUrls.forEach((url) => {
            context += `\nVideo URL: ${url}`;
          });
        }

        return {
          context,
          matchedDocIds: [pinnedDoc.id],
          activePropertyId: pinnedDoc.id,
          isDiscoveryMode: false,
          suggestedButtons: [
            { id: `book_visit_${pinnedDoc.id}`, title: "Book Site Visit" },
            { id: "explore_other_props", title: "Explore Others" },
            { id: "speak_agent", title: "Speak to Agent" },
          ],
        };
      }
    }

    // 4. Case B: Hybrid SQL + Vector Search (Discovery Mode across listings)
    // Compute query embedding
    const queryVector = await getEmbedding(queryText);
    const vectorString = `[${queryVector.join(",")}]`;

    // Dynamically construct SQL WHERE conditions from extracted real-estate filters
    const conditions: string[] = ['"clientId" = $2', 'embedding IS NOT NULL'];
    const sqlParams: unknown[] = [vectorString, clientId];
    let paramIdx = 3;

    if (filters.propertyType) {
      conditions.push(`"propertyType" = $${paramIdx}`);
      sqlParams.push(filters.propertyType);
      paramIdx++;
    }

    if (filters.bhk) {
      conditions.push(`$${paramIdx} = ANY(bhk)`);
      sqlParams.push(filters.bhk);
      paramIdx++;
    }

    if (filters.maxPrice) {
      conditions.push(`("priceMin" IS NULL OR "priceMin" <= $${paramIdx})`);
      sqlParams.push(filters.maxPrice);
      paramIdx++;
    }

    if (filters.minPrice) {
      conditions.push(`("priceMax" IS NULL OR "priceMax" >= $${paramIdx})`);
      sqlParams.push(filters.minPrice);
      paramIdx++;
    }

    const limitParamIdx = paramIdx;
    sqlParams.push(limit);

    // Query top matches with pgvector similarity and applied filters
    let rawResults = await prisma.$queryRawUnsafe<RetrievalResult[]>(
      `
      SELECT 
        id, 
        title, 
        content, 
        "propertyType",
        location,
        city,
        bhk,
        "priceMin",
        "priceMax",
        "priceDisplay",
        status,
        metadata,
        "imageUrls",
        "videoUrls",
        1 - (embedding <=> $1::vector) AS similarity 
      FROM knowledge_base_docs 
      WHERE ${conditions.join(" AND ")}
      ORDER BY embedding <=> $1::vector 
      LIMIT $${limitParamIdx};
      `,
      ...sqlParams,
    );

    // Fall back to relaxed vector search across all properties if strict filters returned 0 matches
    if (rawResults.length === 0 && conditions.length > 2) {
      console.log(`ℹ️ [Hybrid RAG] Filtered search returned 0 matches. Falling back to relaxed vector query.`);
      rawResults = await prisma.$queryRawUnsafe<RetrievalResult[]>(
        `
        SELECT 
          id, 
          title, 
          content, 
          "propertyType",
          location,
          city,
          bhk,
          "priceMin",
          "priceMax",
          "priceDisplay",
          status,
          metadata,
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
    }

    console.log(`🔍 [Hybrid RAG] Retrieved ${rawResults.length} matching properties.`);

    // If single match with high similarity (> 0.65) or only 1 property exists
    if (rawResults.length === 1 || (rawResults.length > 0 && rawResults[0].similarity > 0.68 && !filters.isBroadSearch)) {
      const top = rawResults[0];
      let context = `MATCHED PROPERTY: "${top.title}"\n`;
      if (top.propertyType) context += `Type: ${top.propertyType}\n`;
      if (top.location || top.city) context += `Location: ${[top.location, top.city].filter(Boolean).join(", ")}\n`;
      if (top.bhk && top.bhk.length > 0) context += `Configurations: ${top.bhk.join(", ")} BHK\n`;
      if (top.priceDisplay) context += `Price: ${top.priceDisplay}\n`;
      context += `\nFull Description:\n${top.content}`;

      if (top.imageUrls && top.imageUrls.length > 0) {
        top.imageUrls.forEach((url) => (context += `\nImage URL: ${url}`));
      }
      if (top.videoUrls && top.videoUrls.length > 0) {
        top.videoUrls.forEach((url) => (context += `\nVideo URL: ${url}`));
      }

      return {
        context,
        matchedDocIds: [top.id],
        activePropertyId: top.id,
        isDiscoveryMode: false,
        suggestedButtons: [
          { id: `view_details_${top.id}`, title: "More Details" },
          { id: `book_visit_${top.id}`, title: "Book Site Visit" },
          { id: "explore_other_props", title: "Explore Others" },
        ],
      };
    }

    // Catalog Discovery Mode (Multi-property matching)
    let catalogContext = `AVAILABLE PROPERTY MATCHES IN CATALOG (Found ${rawResults.length}):\n\n`;
    const discoveryButtons: Array<{ id: string; title: string }> = [];

    rawResults.forEach((prop, idx) => {
      // Clean short title for WhatsApp 20-character button limit
      let cleanShortTitle = prop.title
        .replace(/^The\s+/i, "")
        .replace(/\([^)]*\)/g, "")
        .replace(/-.*$/, "")
        .trim();
      if (cleanShortTitle.length > 20) {
        cleanShortTitle = cleanShortTitle.slice(0, 20).trim().replace(/[,\-&|]$/, "").trim();
      }
      discoveryButtons.push({
        id: `select_prop_${prop.id}`,
        title: cleanShortTitle || `Property ${idx + 1}`,
      });

      catalogContext += `[Option ${idx + 1}] ${prop.title}\n`;
      if (prop.location || prop.city) catalogContext += `📍 Location: ${[prop.location, prop.city].filter(Boolean).join(", ")}\n`;
      if (prop.bhk && prop.bhk.length > 0) catalogContext += `🛏 Configurations: ${prop.bhk.join(", ")} BHK\n`;
      if (prop.priceDisplay) catalogContext += `💰 Price: ${prop.priceDisplay}\n`;
      // Include short highlight (first 250 chars)
      const snippet = prop.content.slice(0, 300).replace(/\n+/g, " ");
      catalogContext += `✨ Highlights: ${snippet}...\n\n`;
    });

    catalogContext += `GUIDELINE FOR MULTI-PROPERTY RESPONSE:
Present the matching properties concisely (1-2 lines per property with key price/location highlight).
Invite the lead to select one of the properties to see full details, photos, or book a visit.`;

    return {
      context: catalogContext,
      matchedDocIds: rawResults.map((r) => r.id),
      activePropertyId: null, // Multiple options, lead chooses
      isDiscoveryMode: true,
      suggestedButtons: discoveryButtons.slice(0, 3),
    };
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(`❌ [Hybrid RAG] retrieveRelevantContext failed: ${error.message}`);
    return {
      context: "",
      matchedDocIds: [],
      activePropertyId: null,
      isDiscoveryMode: false,
      suggestedButtons: [],
    };
  }
}
