import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifySession } from "@/lib/auth";

// GET: Fetch Google Sheet configurations
export async function GET(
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

    const configs = await prisma.googleSheetSync.findMany({
      where: { clientId: client.id },
    });

    return NextResponse.json({ configs });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST: Save or update Google Sheet mapping config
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

    if (!client.sheetsEnabled) {
      return NextResponse.json(
        { error: "Google Sheets integration is disabled for your plan" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const { sheetId, sheetName = "Sheet1", columnMapping, id } = body;

    if (!sheetId || !columnMapping) {
      return NextResponse.json(
        { error: "Sheet ID and Column Mapping are required" },
        { status: 400 },
      );
    }

    let config;
    if (id) {
      config = await prisma.googleSheetSync.update({
        where: { id },
        data: {
          sheetId,
          sheetName,
          columnMapping,
        },
      });
    } else {
      config = await prisma.googleSheetSync.create({
        data: {
          clientId: client.id,
          sheetId,
          sheetName,
          columnMapping,
        },
      });
    }

    return NextResponse.json({ success: true, config });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
