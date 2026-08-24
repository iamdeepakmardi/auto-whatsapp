// app/api/clients/[slug]/knowledge-base/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkKBDocQuota, checkStorageQuota } from "@/lib/quotas";
import { getEmbedding } from "@/lib/ai/embeddings";
import { verifySession } from "@/lib/auth";
import { edgeCache, cachedJsonResponse } from "@/lib/cache";

// GET: List all knowledge base documents for a client
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const cacheKey = `kb:${slug}`;
    const docs = await edgeCache.getOrSet(
      cacheKey,
      async () => {
        const client = await prisma.client.findUnique({
          where: { slug },
        });

        if (!client) {
          return null;
        }

        return prisma.knowledgeBaseDoc.findMany({
          where: { clientId: client.id },
          select: {
            id: true,
            propertyCode: true,
            title: true,
            content: true,
            propertyType: true,
            location: true,
            city: true,
            bhk: true,
            carpetAreaSqFt: true,
            reraId: true,
            priceMin: true,
            priceMax: true,
            priceDisplay: true,
            status: true,
            metadata: true,
            fileUrl: true,
            imageUrls: true,
            videoUrls: true,
            fileSizeKB: true,
            createdAt: true,
            updatedAt: true,
          },
          orderBy: { createdAt: "desc" },
        });
      },
      { ttl: 120, tags: [`client:${slug}`, "kb"] },
    );

    if (docs === null) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    return cachedJsonResponse(
      { docs },
      {
        maxAge: 30,
        sMaxAge: 120,
        staleWhileRevalidate: 240,
        isPublic: false,
        tags: [`kb:${slug}`],
      },
    );
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST: Create a new KB document and compute/save its vector embedding
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const client = await prisma.client.findUnique({
      where: { slug },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    // Quotas check
    try {
      await checkKBDocQuota(client.id);
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e));
      return NextResponse.json({ error: err.message }, { status: 429 });
    }

    const body = await request.json();
    const {
      propertyCode,
      title,
      content,
      fileUrl,
      imageUrls,
      videoUrls,
      customFileSizeKB,
      propertyType,
      location,
      city,
      bhk,
      carpetAreaSqFt,
      reraId,
      priceMin,
      priceMax,
      priceDisplay,
      status,
      metadata,
    } = body;

    if (!title || !content) {
      return NextResponse.json(
        { error: "Title and content are required" },
        { status: 400 },
      );
    }

    const fileSizeKB =
      customFileSizeKB ||
      Math.round(Buffer.byteLength(content, "utf8") / 1024) ||
      1;

    try {
      await checkStorageQuota(client.id, fileSizeKB);
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e));
      return NextResponse.json({ error: err.message }, { status: 413 });
    }

    // Generate HuggingFace Vector embedding using structured property synthesis
    let embeddingVector: number[] | null = null;
    try {
      const { buildPropertyEmbeddingText } = await import("@/lib/ai/embeddings");
      const embeddingText = buildPropertyEmbeddingText({
        title,
        content,
        propertyType,
        location,
        city,
        bhk: Array.isArray(bhk) ? bhk : [],
        priceDisplay,
        status,
        metadata,
      });
      embeddingVector = await getEmbedding(embeddingText);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error(
        "⚠️ Embedding generation failed. Document will be saved without embedding:",
        error.message,
      );
    }

    // Save document (omit embedding in prisma write since it's unsupported)
    const doc = await prisma.knowledgeBaseDoc.create({
      data: {
        clientId: client.id,
        propertyCode: propertyCode ? String(propertyCode).trim() : null,
        title,
        content,
        propertyType: propertyType || null,
        location: location || null,
        city: city || null,
        bhk: Array.isArray(bhk) ? bhk : [],
        carpetAreaSqFt:
          carpetAreaSqFt !== undefined &&
          carpetAreaSqFt !== null &&
          carpetAreaSqFt !== ""
            ? Number(carpetAreaSqFt)
            : null,
        reraId: reraId ? String(reraId).trim() : null,
        priceMin:
          priceMin !== undefined && priceMin !== null && priceMin !== ""
            ? Number(priceMin)
            : null,
        priceMax:
          priceMax !== undefined && priceMax !== null && priceMax !== ""
            ? Number(priceMax)
            : null,
        priceDisplay: priceDisplay ? String(priceDisplay).trim() : null,
        status: status || null,
        metadata: metadata || null,
        fileUrl: fileUrl || null,
        imageUrls: imageUrls || [],
        videoUrls: videoUrls || [],
        fileSizeKB,
      },
    });

    // Write vector embedding to pgvector column via raw SQL
    if (embeddingVector && embeddingVector.length > 0) {
      const vectorString = `[${embeddingVector.join(",")}]`;
      await prisma.$executeRawUnsafe(
        `UPDATE knowledge_base_docs SET embedding = $1::vector WHERE id = $2;`,
        vectorString,
        doc.id,
      );
    }

    // Invalidate knowledge base and settings caches
    edgeCache.delete(`kb:${slug}`);
    edgeCache.delete(`settings:${slug}`);

    return NextResponse.json({ success: true, doc }, { status: 201 });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
