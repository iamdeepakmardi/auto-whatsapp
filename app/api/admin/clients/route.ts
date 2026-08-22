// app/api/admin/clients/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import * as bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";

// Helper to check super-admin auth
async function checkSuperAdmin() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return false;
  }
  return true;
}

// GET: List all clients with user/lead counts
export async function GET() {
  if (!(await checkSuperAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const clients = await prisma.client.findMany({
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
    });

    return NextResponse.json({ clients });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST: Create a new client and its admin user atomically
export async function POST(request: NextRequest) {
  if (!(await checkSuperAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
      await tx.whatsAppConfig.create({
        data: {
          clientId: client.id,
          phoneNumberId: "",
          wabaId: "",
          accessToken: "",
          webhookSecret: Math.random().toString(36).substring(2, 15),
          displayPhone: "",
        },
      });

      return { client, user };
    });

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
