// app/api/clients/[slug]/calendar/connect/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getOAuthUrl } from "@/lib/calendar/google-calendar";

/**
 * GET /api/clients/[slug]/calendar/connect
 *
 * Returns the Google OAuth URL for the client to redirect to.
 * The client must have calendarEnabled=true (toggled by super-admin).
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
    select: { id: true, calendarEnabled: true },
  });

  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  if (!client.calendarEnabled) {
    return NextResponse.json(
      {
        error:
          "Calendar integration is not enabled for this account. Contact your administrator.",
      },
      { status: 403 },
    );
  }

  const url = getOAuthUrl(client.id);
  return NextResponse.json({ url });
}
