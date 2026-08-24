// app/api/clients/[slug]/brand/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { edgeCache, cachedJsonResponse } from "@/lib/cache";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const cacheKey = `brand:${slug}`;

    const client = await edgeCache.getOrSet(
      cacheKey,
      () =>
        prisma.client.findUnique({
          where: { slug },
          select: {
            id: true,
            name: true,
            primaryColor: true,
            logoUrl: true,
            agentName: true,
            plan: true,
            isActive: true,
            expiresAt: true,
          },
        }),
      { ttl: 300, tags: [`client:${slug}`, "brand"] },
    );

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    return cachedJsonResponse(
      { client },
      {
        maxAge: 60, // Browser cache for 1 minute
        sMaxAge: 300, // Cloudflare Edge CDN cache for 5 minutes
        staleWhileRevalidate: 600, // Serve stale up to 10 minutes while revalidating
        isPublic: true,
        tags: [`brand:${slug}`],
      },
    );
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
