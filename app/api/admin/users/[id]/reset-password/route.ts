// app/api/admin/users/[id]/reset-password/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifySuperAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { edgeCache } from "@/lib/cache";
import * as bcrypt from "bcryptjs";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { errorResponse } = await verifySuperAdminSession(request);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { newPassword } = body;

    if (!newPassword || typeof newPassword !== "string" || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long" },
        { status: 400 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { id },
      include: { client: { select: { slug: true } } },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { passwordHash },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    // Invalidate edge caches for this user & client
    edgeCache.delete(`auth:user:${id}`);
    if (user.client?.slug) {
      edgeCache.delete(`agents:${user.client.slug}`);
      edgeCache.delete(`settings:${user.client.slug}`);
    }

    return NextResponse.json({
      success: true,
      message: `Password for ${updatedUser.name} (${updatedUser.email}) reset successfully`,
      user: updatedUser,
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
