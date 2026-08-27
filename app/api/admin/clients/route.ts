// app/api/admin/clients/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySuperAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import * as bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";
import { edgeCache, cachedJsonResponse } from "@/lib/cache";
import { encrypt } from "@/lib/crypto";
import crypto from "crypto";

// GET: List all clients with user/lead counts
export async function GET(request: NextRequest) {
  const { errorResponse } = await verifySuperAdminSession(request);
  if (errorResponse) return errorResponse;

  try {
    const clients = await edgeCache.getOrSet(
      "admin:clients",
      () =>
        prisma.client.findMany({
          include: {
            _count: {
              select: {
                users: true,
                leads: true,
                knowledgeBaseDocs: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        }),
      { ttl: 30, tags: ["admin", "clients"] },
    );

    return cachedJsonResponse(
      { clients },
      {
        maxAge: 10,
        sMaxAge: 30,
        staleWhileRevalidate: 60,
        isPublic: false,
        tags: ["admin:clients"],
      },
    );
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST: Create a new client and its admin user atomically
export async function POST(request: NextRequest) {
  const { errorResponse } = await verifySuperAdminSession(request);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const {
      name,
      slug,
      primaryColor = "#2563EB",
      agentName = "Alex",
      isActive = true,
      plan = "starter",
      billingNote = "",
      maxLeads = 500,
      maxAgents = 3,
      maxKBDocs = 20,
      maxStorageMB = 10,
      calendarEnabled = false,
      adminEmail,
      adminPassword,
      adminName,
    } = body;

    // Validation
    if (!name || !slug || !adminEmail || !adminPassword || !adminName) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    // Check if slug or email exists
    const existingClient = await prisma.client.findUnique({ where: { slug } });
    if (existingClient) {
      return NextResponse.json(
        { error: "Client URL slug is already taken" },
        { status: 400 },
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: adminEmail },
    });
    if (existingUser) {
      return NextResponse.json(
        { error: "Email address is already in use" },
        { status: 400 },
      );
    }

    const passwordHash = await bcrypt.hash(adminPassword, 10);

    // Atomically create client and user
    const result = await prisma.$transaction(async (tx) => {
      const client = await tx.client.create({
        data: {
          name,
          slug,
          primaryColor,
          agentName,
          isActive,
          plan,
          billingNote,
          maxLeads:
            maxLeads === "" || maxLeads === null ? null : Number(maxLeads),
          maxAgents:
            maxAgents === "" || maxAgents === null ? null : Number(maxAgents),
          maxKBDocs:
            maxKBDocs === "" || maxKBDocs === null ? null : Number(maxKBDocs),
          maxStorageMB:
            maxStorageMB === "" || maxStorageMB === null
              ? null
              : Number(maxStorageMB),
          calendarEnabled,
        },
      });

      const user = await tx.user.create({
        data: {
          clientId: client.id,
          name: adminName,
          email: adminEmail,
          passwordHash,
          role: UserRole.CLIENT_ADMIN,
        },
      });

      // Default mock configs to get WhatsApp/Sheets settings structured for editing
      const initialSecret = crypto.randomBytes(32).toString("hex");
      await tx.whatsAppConfig.create({
        data: {
          clientId: client.id,
          phoneNumberId: "",
          wabaId: "",
          accessToken: "",
          webhookSecret: encrypt(initialSecret),
          displayPhone: "",
        },
      });

      return { client, user };
    });

    edgeCache.delete("admin:clients");

    return NextResponse.json(
      {
        success: true,
        client: result.client,
        user: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
