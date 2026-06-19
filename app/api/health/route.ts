// app/api/health/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    // Perform a fast, simple database read to keep connection alive
    await prisma.$queryRaw`SELECT 1;`;

    return NextResponse.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      database: "connected",
    });
  } catch (error: any) {
    console.error("❌ Health check failed:", error.message);
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        error: error.message,
      },
      { status: 500 },
    );
  }
}
export const dynamic = "force-dynamic";
