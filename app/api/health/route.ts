// app/api/health/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    // Perform a fast, simple database read to keep connection alive
    await prisma.$queryRaw`SELECT 1;`;

    return NextResponse.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      database: "connected",
    });
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("❌ Health check failed:", err.message);
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        error: err.message,
        stack: err.stack,
      },
      { status: 500 },
    );
  }
}
export const dynamic = "force-dynamic";
