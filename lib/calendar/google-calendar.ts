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

/**
 * Calculates the next 3 available time slots for a client on a given date,
 * ensuring they do not overlap with existing events on their calendar.
 */
export async function getAvailableSlots(
  clientId: string,
  date: Date,
): Promise<Date[]> {
  try {
    const config = await prisma.calendarConfig.findUnique({
      where: { clientId },
    });

    if (!config) {
      console.warn(
        `[Calendar Slots] No calendar config for client ${clientId}`,
      );
      return [];
    }

    const accessToken = await getValidAccessToken(clientId);
    const tz = config.timezone || "Asia/Kolkata";

    // 1. Fetch events for the target date with a +/- 24h buffer to prevent any timezone clipping
    const queryTimeMin = new Date(date.getTime() - 24 * 60 * 60 * 1000);
    const queryTimeMax = new Date(date.getTime() + 48 * 60 * 60 * 1000);

    const calendarId = encodeURIComponent(config.calendarId);
    const queryUrl = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?timeMin=${queryTimeMin.toISOString()}&timeMax=${queryTimeMax.toISOString()}&singleEvents=true&orderBy=startTime`;

    const response = await fetch(queryUrl, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const error = await response.json();
      console.error(`[Calendar Slots] Google API error:`, error);
      return [];
    }

    const data = await response.json();
    const events = data.items || [];

    // 2. Parse year/month/day in the client's local timezone
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const parts = formatter.formatToParts(date);
    const yearVal = parts.find((p) => p.type === "year")?.value;
    const monthVal = parts.find((p) => p.type === "month")?.value;
    const dayVal = parts.find((p) => p.type === "day")?.value;

    if (!yearVal || !monthVal || !dayVal) {
      return [];
    }

    const yearNum = parseInt(yearVal, 10);
    const monthNum = parseInt(monthVal, 10);
    const dayNum = parseInt(dayVal, 10);

    // Helper to get local slot hour/minute converted to UTC Date reliably without fragile string parsing
    const getUTCOffsetDate = (hour: number, minute: number): Date => {
      const utcCandidate = new Date(Date.UTC(yearNum, monthNum - 1, dayNum, hour, minute));
      const partFormatter = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric",
        hour12: false,
      });
      const localParts = partFormatter.formatToParts(utcCandidate);
      const map: Record<string, string> = {};
      localParts.forEach(({ type, value }) => {
        map[type] = value;
      });
      let h = parseInt(map.hour || "0", 10);
      if (h === 24) h = 0;
      const localAsUtc = new Date(
        Date.UTC(
          parseInt(map.year || "0", 10),
          parseInt(map.month || "1", 10) - 1,
          parseInt(map.day || "1", 10),
          h,
          parseInt(map.minute || "0", 10),
          parseInt(map.second || "0", 10),
        ),
      );
      const offset = localAsUtc.getTime() - utcCandidate.getTime();
      return new Date(utcCandidate.getTime() - offset);
    };

    // 3. Generate candidate slots
    const candidates: Date[] = [];
    const duration = config.meetingDuration || 30;

    // Standard business hours: 10:00 AM to 6:00 PM (18:00)
    let currentMin = 10 * 60; // 10:00 AM local
    const endMin = 18 * 60; // 6:00 PM local

    while (currentMin + duration <= endMin) {
      const h = Math.floor(currentMin / 60);
      const m = currentMin % 60;
      candidates.push(getUTCOffsetDate(h, m));
      currentMin += 30; // Offer slots starting every 30 minutes
    }

    // 4. Filter slots against existing calendar events & past times
    const freeSlots = candidates.filter((slotStart) => {
      // 15 minutes buffer from current time
      if (slotStart.getTime() <= Date.now() + 15 * 60 * 1000) {
        return false;
      }
      const slotEnd = new Date(slotStart.getTime() + duration * 60 * 1000);

      for (const event of events) {
        if (!event.start?.dateTime || !event.end?.dateTime) continue;
        const eventStart = new Date(event.start.dateTime);
        const eventEnd = new Date(event.end.dateTime);

        // Check overlap: slotStart < eventEnd && slotEnd > eventStart
        if (slotStart < eventEnd && slotEnd > eventStart) {
          return false;
        }
      }
      return true;
    });

    // Return the next 3 available slots
    return freeSlots.slice(0, 3);
  } catch (err) {
    console.error(`[Calendar Slots] Error getting available slots:`, err);
    return [];
  }
}
