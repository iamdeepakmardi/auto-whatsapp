// app/api/clients/[slug]/settings/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifySession } from "@/lib/auth";
import { encrypt, decrypt } from "@/lib/crypto";
import { Prisma } from "@prisma/client";
import { edgeCache, cachedJsonResponse } from "@/lib/cache";
import crypto from "crypto";

// GET: Fetch settings for client workspace
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const cacheKey = `settings:${slug}`;
    const result = await edgeCache.getOrSet(
      cacheKey,
      async () => {
        const client = await prisma.client.findUnique({
          where: { slug },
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
              },
              orderBy: { createdAt: "asc" },
            },
          },
        });

        if (!client) {
          return null;
        }

        // Calculate actual storage usage across all knowledge base docs
        const docs = await prisma.knowledgeBaseDoc.findMany({
          where: { clientId: client.id },
          select: { fileSizeKB: true },
        });
        const totalSizeKB = docs.reduce((acc, d) => acc + (d.fileSizeKB || 0), 0);
        const storageUsedMB = Number((totalSizeKB / 1024).toFixed(2));

        // Decrypt the webhook secret and mask the access token before sending it to the client
        if (client.whatsAppConfig) {
          client.whatsAppConfig.webhookSecret = decrypt(
            client.whatsAppConfig.webhookSecret,
          );
          client.whatsAppConfig.accessToken = ""; // Masked for security
        }

        return {
          client: {
            ...client,
            storageUsedMB,
          },
        };
      },
      { ttl: 60, tags: [`client:${slug}`, "settings"] },
    );

    if (!result) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    return cachedJsonResponse(result, {
      maxAge: 15,
      sMaxAge: 60,
      staleWhileRevalidate: 120,
      isPublic: false,
      tags: [`settings:${slug}`],
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PUT: Save settings (Branding, WhatsApp, Google Sheets) atomically
export async function PUT(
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

    const body = await request.json();
    const name = body.name;
    const agentName = body.agentName;
    const primaryColor = body.primaryColor;
    const aiModel = body.aiModel || body.model;
    const aiSystemPrompt = body.aiSystemPrompt !== undefined ? body.aiSystemPrompt : body.systemPrompt;
    const whatsAppConfig = body.whatsAppConfig || body.whatsappConfig;
    const googleSheetSync = body.googleSheetSync || body.sheetSync;

    // Perform updates atomically in a transaction
    const updatedClient = await prisma.$transaction(async (tx) => {
      // 1. Update main Client profile
      const c = await tx.client.update({
        where: { id: client.id },
        data: {
          name,
          agentName,
          primaryColor,
          aiModel,
          aiSystemPrompt, // Add custom system prompt update
        },
      });

      // 2. Update WhatsApp Config
      if (whatsAppConfig) {
        const waData: Prisma.WhatsAppConfigUpdateInput = {
          phoneNumberId: whatsAppConfig.phoneNumberId || "",
          wabaId: whatsAppConfig.wabaId || "",
          displayPhone: whatsAppConfig.displayPhone || "",
          greetingTemplate: whatsAppConfig.greetingTemplate || "",
        };

        // Update token if provided in body
        if (whatsAppConfig.accessToken) {
          waData.accessToken = encrypt(whatsAppConfig.accessToken);
        }

        // Generate secure 32-byte webhook verification token
        const rawSecret = crypto.randomBytes(32).toString("hex");
        const encryptedSecret = encrypt(rawSecret);

        await tx.whatsAppConfig.upsert({
          where: { clientId: client.id },
          create: {
            clientId: client.id,
            phoneNumberId: whatsAppConfig.phoneNumberId || "",
            wabaId: whatsAppConfig.wabaId || "",
            accessToken: encrypt(whatsAppConfig.accessToken || ""),
            webhookSecret: encryptedSecret,
            displayPhone: whatsAppConfig.displayPhone || "",
            greetingTemplate: whatsAppConfig.greetingTemplate || "",
          },
          update: waData,
        });
      }

      // 3. Update Google Sheet mapping config
      if (googleSheetSync) {
        const mapping = {
          name:
            googleSheetSync.columnMapping.name !== undefined
              ? Number(googleSheetSync.columnMapping.name)
              : 0,
          phone:
            googleSheetSync.columnMapping.phone !== undefined
              ? Number(googleSheetSync.columnMapping.phone)
              : 1,
          email:
            googleSheetSync.columnMapping.email !== undefined &&
            googleSheetSync.columnMapping.email !== ""
              ? Number(googleSheetSync.columnMapping.email)
              : null,
          notes:
            googleSheetSync.columnMapping.notes !== undefined &&
            googleSheetSync.columnMapping.notes !== ""
              ? Number(googleSheetSync.columnMapping.notes)
              : null,
        };

        if (googleSheetSync.id) {
          await tx.googleSheetSync.update({
            where: { id: googleSheetSync.id },
            data: {
              sheetId: googleSheetSync.sheetId || "",
              sheetName: googleSheetSync.sheetName || "Sheet1",
              columnMapping: mapping,
            },
          });
        } else if (googleSheetSync.sheetId) {
          await tx.googleSheetSync.create({
            data: {
              clientId: client.id,
              sheetId: googleSheetSync.sheetId,
              sheetName: googleSheetSync.sheetName || "Sheet1",
              columnMapping: mapping,
            },
          });
        }
      }

      return c;
    });

    // Invalidate client, brand, settings, status and whatsapp caches
    edgeCache.invalidatePattern(`client:${slug}:*`);
    edgeCache.delete(`brand:${slug}`);
    edgeCache.delete(`settings:${slug}`);
    edgeCache.delete(`client:status:${client.id}`);
    edgeCache.delete(`client:whatsapp:${client.id}`);
    edgeCache.delete("whatsapp:all-configs");
    if (whatsAppConfig?.phoneNumberId) {
      edgeCache.delete(`whatsapp:config:${whatsAppConfig.phoneNumberId}`);
    }

    return NextResponse.json({ success: true, client: updatedClient });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
