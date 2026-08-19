// app/api/admin/clients/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

async function checkSuperAdmin() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return false;
  }
  return true;
}

// GET: Fetch client details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!(await checkSuperAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const client = await prisma.client.findUnique({
      where: { id },
      include: {
        whatsAppConfig: true,
        googleSheetSyncs: true,
        _count: {
          select: {
            users: true,
            leads: true,
            knowledgeBaseDocs: true,
          },
        },
      },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    return NextResponse.json({ client });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PUT: Update client quotas & settings
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!(await checkSuperAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      name,
      slug,
      primaryColor,
      agentName,
      isActive,
      expiresAt,
      plan,
      billingNote,
      maxLeads,
      maxAgents,
      maxKBDocs,
      maxStorageMB,
      aiEnabled,
      whatsappEnabled,
      sheetsEnabled,
      csvImportEnabled,
      calendarEnabled,
      aiModel,
      aiSystemPrompt,
      whatsAppConfig,
    } = body;

    // Check if slug is taken by someone else
    if (slug) {
      const existing = await prisma.client.findFirst({
        where: { slug, NOT: { id } },
      });
      if (existing) {
        return NextResponse.json(
          { error: "Client slug is already in use" },
          { status: 400 },
        );
      }
    }

    const updated = await prisma.client.update({
      where: { id },
      data: {
        name,
        slug,
        primaryColor,
        agentName,
        isActive,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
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
        aiEnabled,
        whatsappEnabled,
        sheetsEnabled,
        csvImportEnabled,
        calendarEnabled,
        aiModel,
        aiSystemPrompt,
        whatsAppConfig: whatsAppConfig
          ? {
              upsert: {
                create: {
                  phoneNumberId: whatsAppConfig.phoneNumberId || "",
                  wabaId: whatsAppConfig.wabaId || "",
                  accessToken: whatsAppConfig.accessToken || "",
                  webhookSecret: whatsAppConfig.webhookSecret || "",
                  displayPhone: whatsAppConfig.displayPhone || "",
                },
                update: {
                  phoneNumberId: whatsAppConfig.phoneNumberId || "",
                  wabaId: whatsAppConfig.wabaId || "",
                  accessToken: whatsAppConfig.accessToken || "",
                  webhookSecret: whatsAppConfig.webhookSecret || "",
                  displayPhone: whatsAppConfig.displayPhone || "",
                },
              },
            }
          : undefined,
      },
    });

    return NextResponse.json({ success: true, client: updated });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE: Deletes client record and cascades
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!(await checkSuperAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await prisma.client.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Client deleted successfully",
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
