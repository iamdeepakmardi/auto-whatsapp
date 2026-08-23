// app/api/clients/[slug]/media/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifySession } from "@/lib/auth";
import { checkStorageQuota } from "@/lib/quotas";
import { uploadMediaFile } from "@/lib/storage";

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

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const folder = (formData.get("folder") as string) || "general";

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const fileSizeKB = Math.round(file.size / 1024);

    // Check client storage quota
    try {
      await checkStorageQuota(client.id, fileSizeKB);
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e));
      return NextResponse.json({ error: err.message }, { status: 413 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const ext = file.name.split(".").pop() || "bin";
    const fileName = `${slug}/${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;

    const uploadResult = await uploadMediaFile({
      buffer,
      fileName,
      mimeType: file.type || "application/octet-stream",
    });

    return NextResponse.json({
      success: true,
      url: uploadResult.url,
      provider: uploadResult.provider,
      fileName,
      sizeKB: fileSizeKB,
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("❌ Media upload route failed:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
