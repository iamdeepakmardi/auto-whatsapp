// app/api/clients/[slug]/calendar/settings/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * PUT /api/clients/[slug]/calendar/settings
 *
 * Update calendar settings: meeting duration, title, calendar ID, timezone.
 * Requires an active calendar connection.
 */
export async function PUT(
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
      { error: "No calendar connected. Connect a calendar first." },
      { status: 404 },
    );
  }

  const body = await request.json();
  const { meetingDuration, meetingTitle, calendarId, timezone } = body;

  // Validate meetingDuration
  if (
    meetingDuration !== undefined &&
    (typeof meetingDuration !== "number" ||
      meetingDuration < 15 ||
      meetingDuration > 480)
  ) {
    return NextResponse.json(
      { error: "meetingDuration must be a number between 15 and 480 minutes" },
      { status: 400 },
    );
  }

  const updated = await prisma.calendarConfig.update({
    where: { clientId: client.id },
    data: {
      ...(meetingDuration !== undefined && { meetingDuration }),
      ...(meetingTitle !== undefined && { meetingTitle: String(meetingTitle) }),
      ...(calendarId !== undefined && { calendarId: String(calendarId) }),
      ...(timezone !== undefined && { timezone: String(timezone) }),
    },
    select: {
      calendarId: true,
      meetingDuration: true,
      meetingTitle: true,
      timezone: true,
    },
  });

  return NextResponse.json({ success: true, config: updated });
}
