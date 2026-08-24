// app/api/clients/[slug]/agents/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkAgentQuota } from "@/lib/quotas";
import * as bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";
import { verifySession } from "@/lib/auth";
import { edgeCache, cachedJsonResponse } from "@/lib/cache";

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

    // Check agent limits
    try {
      await checkAgentQuota(client.id);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unknown error";
      return NextResponse.json({ error: message }, { status: 429 });
    }

    const body = await request.json();
    const { name, email, password } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Missing required agent credentials" },
        { status: 400 },
      );
    }

    // Check if email already registered
    const existing = await prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Email address is already registered" },
        { status: 400 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        clientId: client.id,
        name,
        email,
        passwordHash,
        role: UserRole.AGENT,
      },
    });

    // Invalidate agents and settings cache
    edgeCache.delete(`agents:${slug}`);
    edgeCache.delete(`settings:${slug}`);

    return NextResponse.json(
      {
        success: true,
        agent: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// GET: List all agents for this client
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const cacheKey = `agents:${slug}`;
    const agents = await edgeCache.getOrSet(
      cacheKey,
      async () => {
        const client = await prisma.client.findUnique({
          where: { slug },
        });

        if (!client) {
          return null;
        }

        return prisma.user.findMany({
          where: {
            clientId: client.id,
            role: { in: [UserRole.AGENT, UserRole.CLIENT_ADMIN] },
          },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isActive: true,
          },
          orderBy: { name: "asc" },
        });
      },
      { ttl: 60, tags: [`client:${slug}`, "agents"] },
    );

    if (agents === null) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    return cachedJsonResponse(
      { agents },
      {
        maxAge: 15,
        sMaxAge: 60,
        staleWhileRevalidate: 120,
        isPublic: false,
        tags: [`agents:${slug}`],
      },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
