// app/api/clients/[slug]/knowledge-base/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEmbedding } from "@/lib/ai/embeddings";
import { checkStorageQuota } from "@/lib/quotas";
import { verifySession } from "@/lib/auth";
import { edgeCache } from "@/lib/cache";
import { supabase } from "@/lib/supabase";

// Helper to extract relative object path from a Supabase storage URL
function extractStoragePath(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = url.match(/\/kb-media\/(.+)$/);
  if (match && match[1]) {
    return decodeURIComponent(match[1].split("?")[0]);
  }
  return null;
}

// Helper to delete files from Supabase Storage bucket 'kb-media'
async function deleteFilesFromStorage(urls: (string | null | undefined)[]) {
  const paths: string[] = [];
  urls.forEach((u) => {
    const path = extractStoragePath(u);
    if (path && !paths.includes(path)) {
      paths.push(path);
    }
  });

  if (paths.length === 0) return;

  console.log(
    `🗑️ Deleting ${paths.length} file(s) from Supabase Storage bucket 'kb-media':`,
    paths,
  );
  try {
    const { data, error } = await supabase.storage
      .from("kb-media")
      .remove(paths);
    if (error) {
      console.error(
        "⚠️ Failed to delete files from Supabase Storage:",
        error.message,
      );
    } else {
      console.log("✅ Files successfully removed from Supabase Storage:", data);
    }
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("⚠️ Error calling Supabase storage remove:", error.message);
  }
}

// Helper to resolve client and doc
async function getClientAndDoc(slug: string, id: string) {
  const client = await prisma.client.findUnique({
    where: { slug },
  });

  if (!client) return { error: "Client not found", status: 404 };

  const doc = await prisma.knowledgeBaseDoc.findFirst({
    where: { id, clientId: client.id },
  });

  if (!doc) return { error: "Document not found", status: 404 };

  return { client, doc };
}

// GET: Fetch individual document
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  try {
    const { slug, id } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const res = await getClientAndDoc(slug, id);
    if ("error" in res) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }

    return NextResponse.json({ doc: res.doc });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PUT / PATCH: Update document, recompute vector embedding, and clean up removed storage files
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  try {
    const { slug, id } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const res = await getClientAndDoc(slug, id);
    if ("error" in res) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }

    const { client, doc } = res;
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

    // Identify files removed during this edit and delete them from Supabase Storage
    const oldUrls = [
      doc.fileUrl,
      ...(doc.imageUrls || []),
      ...(doc.videoUrls || []),
    ].filter(Boolean);

    const newUrls = [
      fileUrl || null,
      ...(imageUrls || []),
      ...(videoUrls || []),
    ].filter(Boolean);

    const removedUrls = oldUrls.filter((url) => !newUrls.includes(url));
    if (removedUrls.length > 0) {
      await deleteFilesFromStorage(removedUrls);
    }

    const newFileSizeKB =
      customFileSizeKB ||
      Math.round(Buffer.byteLength(content, "utf8") / 1024) ||
      1;
    const sizeDifference = newFileSizeKB - (doc.fileSizeKB || 0);

    // Validate storage quota if file size increased
    if (sizeDifference > 0) {
      try {
        await checkStorageQuota(client.id, sizeDifference);
      } catch (e) {
        const err = e instanceof Error ? e : new Error(String(e));
        return NextResponse.json({ error: err.message }, { status: 413 });
      }
    }

    // Re-generate vector embedding using structured property synthesis
    let embeddingVector: number[] | null = null;
    try {
      const { buildPropertyEmbeddingText } = await import("@/lib/ai/embeddings");
      const embeddingText = buildPropertyEmbeddingText({
        title,
        content,
        propertyType: propertyType || doc.propertyType,
        location: location || doc.location,
        city: city || doc.city,
        bhk: Array.isArray(bhk) ? bhk : doc.bhk,
        priceDisplay: priceDisplay || doc.priceDisplay,
        status: status || doc.status,
        metadata: metadata !== undefined ? metadata : (doc.metadata as Record<string, unknown>),
      });
      embeddingVector = await getEmbedding(embeddingText);
    } catch (err) {
      const errorObj = err instanceof Error ? err : new Error(String(err));
      console.error(
        "⚠️ Re-indexing failed. Embedding will remain unchanged:",
        errorObj.message,
      );
    }

    const updated = await prisma.knowledgeBaseDoc.update({
      where: { id },
      data: {
        propertyCode: propertyCode ? String(propertyCode).trim() : null,
        title,
        content,
        propertyType: propertyType || null,
        location: location || null,
        city: city || null,
        bhk: Array.isArray(bhk) ? bhk : doc.bhk,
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
        metadata: metadata !== undefined ? metadata : doc.metadata,
        fileUrl: fileUrl || null,
        imageUrls: imageUrls || [],
        videoUrls: videoUrls || [],
        fileSizeKB: newFileSizeKB,
      },
    });

    // Write updated vector embedding to pgvector column
    if (embeddingVector && embeddingVector.length > 0) {
      const vectorString = `[${embeddingVector.join(",")}]`;
      await prisma.$executeRawUnsafe(
        `UPDATE knowledge_base_docs SET embedding = $1::vector WHERE id = $2;`,
        vectorString,
        id,
      );
    }

    // Invalidate knowledge base and settings caches
    edgeCache.delete(`kb:${slug}`);
    edgeCache.delete(`settings:${slug}`);

    return NextResponse.json({ success: true, doc: updated });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export const PATCH = PUT;

// DELETE: Deletes document from database and deletes attached files from Supabase Storage
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  try {
    const { slug, id } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const res = await getClientAndDoc(slug, id);
    if ("error" in res) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }

    const { doc } = res;

    // 1. Delete all attached storage files from Supabase Storage bucket 'kb-media'
    const urlsToDelete = [
      doc.fileUrl,
      ...(doc.imageUrls || []),
      ...(doc.videoUrls || []),
    ];
    await deleteFilesFromStorage(urlsToDelete);

    // 2. Delete document record from Prisma database
    await prisma.knowledgeBaseDoc.delete({
      where: { id },
    });

    // Invalidate knowledge base and settings caches
    edgeCache.delete(`kb:${slug}`);
    edgeCache.delete(`settings:${slug}`);

    return NextResponse.json({
      success: true,
      message: "Document and associated storage files deleted successfully",
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
