// app/api/clients/[slug]/knowledge-base/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkKBDocQuota, checkStorageQuota } from "@/lib/quotas";
import { getEmbedding } from "@/lib/ai/embeddings";

// GET: List all knowledge base documents for a client
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const client = await prisma.client.findUnique({
      where: { slug },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const docs = await prisma.knowledgeBaseDoc.findMany({
      where: { clientId: client.id },
      select: {
        id: true,
        title: true,
        content: true,
        fileUrl: true,
        fileSizeKB: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ docs });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Create a new KB document and compute/save its vector embedding
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const client = await prisma.client.findUnique({
      where: { slug },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    // Quotas check
    try {
      await checkKBDocQuota(client.id);
    } catch (e: any) {
      return NextResponse.json({ error: e.message }, { status: 429 });
    }

    const body = await request.json();
    const { title, content, fileUrl } = body;

    if (!title || !content) {
      return NextResponse.json(
        { error: "Title and content are required" },
        { status: 400 },
      );
    }

    const fileSizeKB =
      Math.round(Buffer.byteLength(content, "utf8") / 1024) || 1;

    try {
      await checkStorageQuota(client.id, fileSizeKB);
    } catch (e: any) {
      return NextResponse.json({ error: e.message }, { status: 413 });
    }

    // Generate HuggingFace Vector embedding
    let embeddingVector: number[] | null = null;
    try {
      embeddingVector = await getEmbedding(content);
    } catch (err: any) {
      console.error(
        "⚠️ Embedding generation failed. Document will be saved without embedding:",
        err.message,
      );
    }

    // Save document (omit embedding in prisma write since it's unsupported)
    const doc = await prisma.knowledgeBaseDoc.create({
      data: {
        clientId: client.id,
        title,
        content,
        fileUrl: fileUrl || null,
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

    return NextResponse.json({ success: true, doc }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
