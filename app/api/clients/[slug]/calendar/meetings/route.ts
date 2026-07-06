// app/api/clients/[slug]/calendar/meetings/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * GET /api/clients/[slug]/calendar/meetings
 *
 * List all AI-scheduled meetings for this client, with lead info.
 *
 * Query params:
 *   - status: "CONFIRMED" | "CANCELLED" (optional, default: all)
 *   - page: number (default: 1)
 *   - limit: number (default: 20)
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
    select: { id: true },
  });

  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || undefined;
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = Math.min(parseInt(searchParams.get("limit") || "20", 10), 100);
  const skip = (page - 1) * limit;

  const [meetings, total] = await Promise.all([
    prisma.scheduledMeeting.findMany({
      where: {
        clientId: client.id,
        ...(status && { status }),
      },
      include: {
        lead: {
          select: { name: true, phone: true, email: true },
        },
      },
      orderBy: { startTime: "asc" },
      skip,
      take: limit,
    }),
    prisma.scheduledMeeting.count({
      where: {
        clientId: client.id,
        ...(status && { status }),
      },
    }),
  ]);

  return NextResponse.json({ meetings, total, page });
}
