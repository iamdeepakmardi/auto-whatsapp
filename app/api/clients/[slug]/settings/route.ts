// app/api/clients/[slug]/settings/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// GET: Fetch settings for client workspace
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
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
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    return NextResponse.json({ client });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT: Save settings (Branding, WhatsApp, Google Sheets) atomically
export async function PUT(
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

    const body = await request.json();
    const {
      name,
      agentName,
      primaryColor,
      aiModel,
      whatsAppConfig,
      googleSheetSync,
    } = body;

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
        },
      });

      // 2. Update WhatsApp Config
      if (whatsAppConfig) {
        const waData: any = {
          phoneNumberId: whatsAppConfig.phoneNumberId || "",
          wabaId: whatsAppConfig.wabaId || "",
          displayPhone: whatsAppConfig.displayPhone || "",
          greetingTemplate: whatsAppConfig.greetingTemplate || "",
        };

        // Update token if provided in body
        if (whatsAppConfig.accessToken) {
          waData.accessToken = whatsAppConfig.accessToken;
        }

        await tx.whatsAppConfig.upsert({
          where: { clientId: client.id },
          create: {
            clientId: client.id,
            phoneNumberId: whatsAppConfig.phoneNumberId || "",
            wabaId: whatsAppConfig.wabaId || "",
            accessToken: whatsAppConfig.accessToken || "",
            webhookSecret: Math.random().toString(36).substring(2, 15),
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

    return NextResponse.json({ success: true, client: updatedClient });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
