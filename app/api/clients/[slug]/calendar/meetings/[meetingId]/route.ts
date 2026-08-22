// app/api/clients/[slug]/calendar/meetings/[meetingId]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifySession } from "@/lib/auth";

// PATCH: Cancel a scheduled meeting
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; meetingId: string }> },
) {
  try {
    const { slug, meetingId } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const client = await prisma.client.findUnique({ where: { slug } });
    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const body = await request.json();
    const { status } = body;

    if (!["CANCELLED", "CONFIRMED"].includes(status)) {
      return NextResponse.json(
        { error: "status must be CANCELLED or CONFIRMED" },
        { status: 400 },
      );
    }

    const meeting = await prisma.scheduledMeeting.findFirst({
      where: { id: meetingId, clientId: client.id },
    });

    if (!meeting) {
      return NextResponse.json({ error: "Meeting not found" }, { status: 404 });
    }

    const updated = await prisma.scheduledMeeting.update({
      where: { id: meetingId },
      data: { status },
    });

    return NextResponse.json({ success: true, meeting: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
