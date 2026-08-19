// app/api/clients/[slug]/leads/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { LeadStatus } from "@prisma/client";
import { verifySession } from "@/lib/auth";

// Helper to resolve client and lead
async function getClientAndLead(slug: string, id: string) {
  const client = await prisma.client.findUnique({
    where: { slug },
  });

  if (!client) return { error: "Client not found", status: 404 };

  const lead = await prisma.lead.findFirst({
    where: { id, clientId: client.id },
    include: { conversation: true },
  });

  if (!lead) return { error: "Lead not found", status: 404 };

  return { client, lead };
}

// GET: Fetch individual lead details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  try {
    const { slug, id } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const res = await getClientAndLead(slug, id);
    if ("error" in res) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }

    return NextResponse.json({ lead: res.lead });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PUT: Update lead details (e.g. status, notes, tags)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  try {
    const { slug, id } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const res = await getClientAndLead(slug, id);
    if ("error" in res) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }

    const body = await request.json();
    const { name, email, notes, status } = body;

    const updated = await prisma.lead.update({
      where: { id },
      data: {
        name,
        email: email || null,
        notes: notes || null,
        status: status ? (status as LeadStatus) : undefined,
      },
    });

    return NextResponse.json({ success: true, lead: updated });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PATCH: Partially update lead details (e.g. just status or notes)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  try {
    const { slug, id } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const res = await getClientAndLead(slug, id);
    if ("error" in res) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }

    const body = await request.json();
    const { name, email, notes, status } = body;

    const dataToUpdate: Record<string, unknown> = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (email !== undefined) dataToUpdate.email = email || null;
    if (notes !== undefined) dataToUpdate.notes = notes || null;
    if (status !== undefined) dataToUpdate.status = status as LeadStatus;

    const updated = await prisma.lead.update({
      where: { id },
      data: dataToUpdate,
    });

    return NextResponse.json({ success: true, lead: updated });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE: Deletes lead and cascades to conversation / messages
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  try {
    const { slug, id } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const res = await getClientAndLead(slug, id);
    if ("error" in res) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }

    await prisma.lead.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Lead deleted successfully",
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
