// app/api/admin/clients/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySuperAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { edgeCache, cachedJsonResponse } from "@/lib/cache";
import { encrypt, decrypt } from "@/lib/crypto";
import crypto from "crypto";

// GET: Fetch client details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { errorResponse } = await verifySuperAdminSession(request);
  if (errorResponse) return errorResponse;

  try {
    const client = await edgeCache.getOrSet(
      `admin:client:${id}`,
      () =>
        prisma.client.findUnique({
          where: { id },
          include: {
            whatsAppConfig: true,
            googleSheetSyncs: true,
            users: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                createdAt: true,
              },
              orderBy: { createdAt: "asc" },
            },
            _count: {
              select: {
                users: true,
                leads: true,
                knowledgeBaseDocs: true,
              },
            },
          },
        }),
      { ttl: 30, tags: ["admin", `client:${id}`] },
    );

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    if (client.whatsAppConfig) {
      client.whatsAppConfig.webhookSecret = decrypt(
        client.whatsAppConfig.webhookSecret,
      );
      client.whatsAppConfig.accessToken = ""; // Mask for security
    }

    return cachedJsonResponse(
      { client },
      {
        maxAge: 10,
        sMaxAge: 30,
        staleWhileRevalidate: 60,
        isPublic: false,
        tags: [`admin:client:${id}`],
      },
    );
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
  const { errorResponse: putError } = await verifySuperAdminSession(request);
  if (putError) return putError;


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
      },
    });

    if (whatsAppConfig) {
      const existingWa = await prisma.whatsAppConfig.findUnique({
        where: { clientId: id },
      });

      const encryptedToken = whatsAppConfig.accessToken
        ? encrypt(whatsAppConfig.accessToken)
        : existingWa?.accessToken || "";

      let encryptedSecret = existingWa?.webhookSecret;
      if (whatsAppConfig.webhookSecret) {
        encryptedSecret = encrypt(whatsAppConfig.webhookSecret);
      } else if (!encryptedSecret) {
        encryptedSecret = encrypt(crypto.randomBytes(32).toString("hex"));
      }

      await prisma.whatsAppConfig.upsert({
        where: { clientId: id },
        create: {
          clientId: id,
          phoneNumberId: whatsAppConfig.phoneNumberId || "",
          wabaId: whatsAppConfig.wabaId || "",
          accessToken: encryptedToken,
          webhookSecret: encryptedSecret,
          displayPhone: whatsAppConfig.displayPhone || "",
          greetingTemplate: whatsAppConfig.greetingTemplate || undefined,
        },
        update: {
          phoneNumberId: whatsAppConfig.phoneNumberId || "",
          wabaId: whatsAppConfig.wabaId || "",
          ...(whatsAppConfig.accessToken ? { accessToken: encryptedToken } : {}),
          webhookSecret: encryptedSecret,
          displayPhone: whatsAppConfig.displayPhone || "",
          ...(whatsAppConfig.greetingTemplate ? { greetingTemplate: whatsAppConfig.greetingTemplate } : {}),
        },
      });
    }

    // Invalidate caches
    edgeCache.delete("admin:clients");
    edgeCache.delete(`admin:client:${id}`);
    edgeCache.delete(`client:status:${id}`);
    edgeCache.delete(`client:whatsapp:${id}`);
    if (updated.slug) {
      edgeCache.invalidatePattern(`client:${updated.slug}:*`);
      edgeCache.delete(`brand:${updated.slug}`);
      edgeCache.delete(`settings:${updated.slug}`);
      edgeCache.delete(`analytics:${updated.slug}`);
    }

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
  const { errorResponse: delError } = await verifySuperAdminSession(request);
  if (delError) return delError;

  try {
    const existing = await prisma.client.findUnique({
      where: { id },
      select: { slug: true },
    });

    await prisma.client.delete({
      where: { id },
    });

    // Invalidate caches
    edgeCache.delete("admin:clients");
    edgeCache.delete(`admin:client:${id}`);
    edgeCache.delete(`client:status:${id}`);
    edgeCache.delete(`client:whatsapp:${id}`);
    if (existing?.slug) {
      edgeCache.invalidatePattern(`client:${existing.slug}:*`);
      edgeCache.delete(`brand:${existing.slug}`);
      edgeCache.delete(`settings:${existing.slug}`);
      edgeCache.delete(`analytics:${existing.slug}`);
    }

    return NextResponse.json({
      success: true,
      message: "Client deleted successfully",
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
