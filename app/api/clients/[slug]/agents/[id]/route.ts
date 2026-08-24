// app/api/clients/[slug]/agents/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { UserRole } from "@prisma/client";
import { verifySession } from "@/lib/auth";
import { edgeCache } from "@/lib/cache";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  try {
    const { slug, id } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const client = await prisma.client.findUnique({
      where: { slug },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const user = await prisma.user.findFirst({
      where: { id, clientId: client.id },
    });

    if (!user) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    if (user.role === UserRole.CLIENT_ADMIN) {
      return NextResponse.json(
        { error: "Cannot delete the primary workspace administrator" },
        { status: 400 },
      );
    }

    await prisma.user.delete({
      where: { id },
    });

    // Invalidate caches
    edgeCache.delete(`agents:${slug}`);
    edgeCache.delete(`settings:${slug}`);
    edgeCache.delete(`auth:user:${id}`);

    return NextResponse.json({
      success: true,
      message: "Agent deleted successfully",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> },
) {
  try {
    const { slug, id } = await params;
    const { errorResponse } = await verifySession(request, slug);
    if (errorResponse) return errorResponse;

    const client = await prisma.client.findUnique({
      where: { slug },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const user = await prisma.user.findFirst({
      where: { id, clientId: client.id },
    });

    if (!user) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    const body = await request.json();
    const { name, email, isActive, password } = body;

    const dataToUpdate: {
      name?: string;
      email?: string;
      isActive?: boolean;
      passwordHash?: string;
    } = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (email !== undefined) dataToUpdate.email = email;
    if (isActive !== undefined) dataToUpdate.isActive = isActive;

    if (password) {
      const bcrypt = await import("bcryptjs");
      dataToUpdate.passwordHash = await bcrypt.hash(password, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: dataToUpdate,
    });

    // Invalidate caches
    edgeCache.delete(`agents:${slug}`);
    edgeCache.delete(`settings:${slug}`);
    edgeCache.delete(`auth:user:${id}`);

    return NextResponse.json({
      success: true,
      agent: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        isActive: updatedUser.isActive,
        role: updatedUser.role,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
