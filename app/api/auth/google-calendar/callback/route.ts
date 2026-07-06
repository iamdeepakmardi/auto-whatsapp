// app/api/auth/google-calendar/callback/route.ts
import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForTokens } from "@/lib/calendar/google-calendar";
import { prisma } from "@/lib/db";

/**
 * GET /api/auth/google-calendar/callback
 *
 * Google redirects here after the user grants calendar access.
 * Exchanges the authorization code for access + refresh tokens,
 * then redirects the user back to their dashboard settings page.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state"); // clientId passed as state
  const error = searchParams.get("error");

  // Handle OAuth errors (e.g. user denied access)
  if (error) {
    console.error(`[Calendar OAuth] Error from Google: ${error}`);
    return NextResponse.redirect(
      new URL(
        `/dashboard?calendar_error=${encodeURIComponent(error)}`,
        request.url,
      ),
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      new URL(`/dashboard?calendar_error=missing_code`, request.url),
    );
  }

  const clientId = state;

  try {
    await exchangeCodeForTokens(code, clientId);

    // Fetch the client slug to redirect to the right dashboard
    const client = await prisma.client.findUnique({
      where: { id: clientId },
      select: { slug: true },
    });

    if (!client) {
      throw new Error(`Client ${clientId} not found`);
    }

    return NextResponse.redirect(
      new URL(
        `/dashboard/${client.slug}/settings?calendar_connected=1`,
        request.url,
      ),
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`[Calendar OAuth] Token exchange failed: ${message}`);
    return NextResponse.redirect(
      new URL(
        `/dashboard?calendar_error=${encodeURIComponent(message)}`,
        request.url,
      ),
    );
  }
}
