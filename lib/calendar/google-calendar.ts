// lib/calendar/google-calendar.ts
import { prisma } from "../db";
import { encrypt, decrypt } from "../crypto";

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

export interface CreateEventParams {
  clientId: string;
  leadName: string;
  leadEmail?: string | null;
  conversationId: string;
  leadId: string;
  startTime: Date;
}

export interface CreatedEvent {
  googleEventId: string;
  meetingLink?: string;
  startTime: Date;
  endTime: Date;
}

interface GoogleTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
}

// ─────────────────────────────────────────────
// OAuth URL Generation
// ─────────────────────────────────────────────

/**
 * Returns the Google OAuth2 consent URL for a client to authorize calendar access.
 * The `state` param carries the clientId so the callback knows who to associate tokens with.
 */
export function getOAuthUrl(clientId: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: getRedirectUri(),
    response_type: "code",
    scope: [
      "https://www.googleapis.com/auth/calendar.events",
      "https://www.googleapis.com/auth/calendar.readonly",
    ].join(" "),
    access_type: "offline",
    prompt: "consent", // force refresh_token to be returned
    state: clientId,
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

// ─────────────────────────────────────────────
// Token Exchange
// ─────────────────────────────────────────────

/**
 * Exchanges an OAuth authorization code for access + refresh tokens,
 * encrypts them, and upserts a CalendarConfig for the client.
 */
export async function exchangeCodeForTokens(
  code: string,
  clientId: string,
): Promise<void> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: getRedirectUri(),
      grant_type: "authorization_code",
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(
      `Google token exchange failed: ${error.error_description || error.error}`,
    );
  }

  const tokens: GoogleTokenResponse = await response.json();

  if (!tokens.refresh_token) {
    throw new Error(
      "No refresh_token received. User may need to revoke access and reconnect.",
    );
  }

  const tokenExpiresAt = new Date(Date.now() + tokens.expires_in * 1000);

  // Fetch the client timezone for default
  const client = await prisma.client.findUnique({
    where: { id: clientId },
    select: { timezone: true },
  });

  await prisma.calendarConfig.upsert({
    where: { clientId },
    create: {
      clientId,
      googleAccessToken: encrypt(tokens.access_token),
      googleRefreshToken: encrypt(tokens.refresh_token),
      tokenExpiresAt,
      timezone: client?.timezone || "Asia/Kolkata",
    },
    update: {
      googleAccessToken: encrypt(tokens.access_token),
      googleRefreshToken: encrypt(tokens.refresh_token),
      tokenExpiresAt,
    },
  });

  console.log(`✅ Calendar tokens stored for client ${clientId}`);
}

// ─────────────────────────────────────────────
// Access Token (with auto-refresh)
// ─────────────────────────────────────────────

/**
 * Returns a valid (possibly refreshed) access token for a client.
 * Transparently refreshes using the stored refresh token if expired.
 */
export async function getValidAccessToken(clientId: string): Promise<string> {
  const config = await prisma.calendarConfig.findUnique({
    where: { clientId },
  });

  if (!config) {
    throw new Error(`No calendar config found for client ${clientId}`);
  }

  // If token is still valid (with 2min buffer), return it directly
  const now = new Date();
  const twoMinutesFromNow = new Date(now.getTime() + 2 * 60 * 1000);
  if (config.tokenExpiresAt > twoMinutesFromNow) {
    return decrypt(config.googleAccessToken);
  }

  // Refresh the access token
  console.log(
    `🔄 Refreshing Google Calendar access token for client ${clientId}...`,
  );
  const refreshToken = decrypt(config.googleRefreshToken);

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      grant_type: "refresh_token",
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(
      `Google token refresh failed: ${error.error_description || error.error}`,
    );
  }

  const tokens: GoogleTokenResponse = await response.json();
  const tokenExpiresAt = new Date(Date.now() + tokens.expires_in * 1000);

  await prisma.calendarConfig.update({
    where: { clientId },
    data: {
      googleAccessToken: encrypt(tokens.access_token),
      tokenExpiresAt,
    },
  });

  return tokens.access_token;
}

// ─────────────────────────────────────────────
// Create Calendar Event
// ─────────────────────────────────────────────

/**
 * Creates a Google Calendar event and saves a ScheduledMeeting record.
 * Returns the meeting details including event ID and Meet link.
 */
export async function createCalendarEvent(
  params: CreateEventParams,
): Promise<CreatedEvent> {
  const { clientId, leadName, leadEmail, conversationId, leadId, startTime } =
    params;

  const config = await prisma.calendarConfig.findUnique({
    where: { clientId },
    include: { client: { select: { name: true } } },
  });

  if (!config) {
    throw new Error(`No calendar configured for client ${clientId}`);
  }

  const accessToken = await getValidAccessToken(clientId);

  const endTime = new Date(
    startTime.getTime() + config.meetingDuration * 60 * 1000,
  );

  const attendees = leadEmail ? [{ email: leadEmail }] : [];

  const eventBody = {
    summary: `${config.meetingTitle} — ${leadName}`,
    description: `Meeting scheduled via WhatsApp AI assistant.\nClient: ${config.client.name}\nLead: ${leadName}${leadEmail ? `\nEmail: ${leadEmail}` : ""}`,
    start: {
      dateTime: startTime.toISOString(),
      timeZone: config.timezone,
    },
    end: {
      dateTime: endTime.toISOString(),
      timeZone: config.timezone,
    },
    attendees,
    conferenceData: {
      createRequest: {
        requestId: `meeting-${Date.now()}`,
        conferenceSolutionKey: { type: "hangoutsMeet" },
      },
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: "email", minutes: 60 },
        { method: "popup", minutes: 15 },
      ],
    },
  };

  const calendarId = encodeURIComponent(config.calendarId);
  const url = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?conferenceDataVersion=1`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(eventBody),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(
      `Google Calendar API error: ${JSON.stringify(error.error)}`,
    );
  }

  const event = await response.json();
  const meetingLink =
    event.conferenceData?.entryPoints?.find(
      (ep: { entryPointType: string; uri: string }) =>
        ep.entryPointType === "video",
    )?.uri || undefined;

  // Persist the scheduled meeting
  await prisma.scheduledMeeting.create({
    data: {
      clientId,
      leadId,
      conversationId,
      googleEventId: event.id,
      startTime,
      endTime,
      meetingLink: meetingLink || null,
      status: "CONFIRMED",
    },
  });

  console.log(
    `📅 Meeting created: ${event.id} for lead ${leadName} at ${startTime.toISOString()}`,
  );

  return {
    googleEventId: event.id,
    meetingLink,
    startTime,
    endTime,
  };
}

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

function getRedirectUri(): string {
  return (
    process.env.GOOGLE_CALENDAR_REDIRECT_URI ||
    `${process.env.NEXTAUTH_URL}/api/auth/google-calendar/callback`
  );
}

/**
 * Check if a client has a connected and active calendar.
 */
export async function isCalendarConnected(clientId: string): Promise<boolean> {
  const config = await prisma.calendarConfig.findUnique({
    where: { clientId },
    select: { id: true },
  });
  return !!config;
}
