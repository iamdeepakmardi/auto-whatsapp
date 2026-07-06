// app/api/clients/[slug]/calendar/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * GET /api/clients/[slug]/calendar
 *
 * Returns calendar connection status and configuration for this client.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  const { errorResponse, session } = await verifySession(request, slug);
  if (errorResponse || !session) return errorResponse;

  const client = await prisma.client.findUnique({
    where: { slug },
    select: {
      id: true,
      calendarEnabled: true,
      calendarConfig: {
        select: {
          calendarId: true,
          meetingDuration: true,
          meetingTitle: true,
          timezone: true,
          createdAt: true,
        },
      },
    },
  });

  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  return NextResponse.json({
    enabled: client.calendarEnabled,
    connected: !!client.calendarConfig,
    config: client.calendarConfig || null,
  });
}

/**
 * DELETE /api/clients/[slug]/calendar
 *
 * Disconnects the Google Calendar by deleting the CalendarConfig.
 * This also stops AI from scheduling future meetings.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  const { errorResponse, session } = await verifySession(request, slug);
  if (errorResponse || !session) return errorResponse;

  const client = await prisma.client.findUnique({
    where: { slug },
    select: { id: true },
  });

  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  const existing = await prisma.calendarConfig.findUnique({
    where: { clientId: client.id },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "No calendar connected" },
      { status: 404 },
    );
  }

  await prisma.calendarConfig.delete({ where: { clientId: client.id } });

  console.log(`🗑️ Calendar disconnected for client ${client.id}`);
  return NextResponse.json({ success: true, message: "Calendar disconnected" });
}
