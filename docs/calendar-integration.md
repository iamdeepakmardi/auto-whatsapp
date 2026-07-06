# Google Calendar Integration — AI Meeting Scheduling

## Overview

When a client connects their Google Calendar, the AI assistant can automatically schedule property site visits, consultations, and calls on the broker's behalf — entirely through WhatsApp conversation.

**How it looks from the lead's perspective:**

```
Lead:  "Can I visit the 3BHK property this weekend?"
AI:    "Sure! What time works best for you on Saturday or Sunday?"
Lead:  "Saturday at 11 AM would be perfect."
AI:    "Great! I've scheduled a site visit for you:

        ✅ Meeting Confirmed!
        📅 Saturday, 28 June 2026, 11:00 AM
        🔗 Join: https://meet.google.com/abc-defg-hij

        You'll receive a calendar invitation shortly."
```

The broker sees the event appear on their Google Calendar instantly. No manual work needed.

---

## How It Works

### Architecture

```
WhatsApp Lead Message
       ↓
  AI Reply Worker
       ↓
  [Scheduling intent detected in prompt?]
       ↓ YES
  AI emits [SCHEDULE_MEETING: 2026-06-28T11:00]
       ↓
  Worker parses tag
       ↓
  Google Calendar API → Create Event + Meet Link
       ↓
  ScheduledMeeting saved to DB
       ↓
  Confirmation appended to WhatsApp reply
       ↓
  Lead receives formatted booking confirmation
```

### AI Tag Protocol

The AI system prompt (when `calendarEnabled=true` and calendar is connected) instructs the model to:

1. Detect scheduling intent in the lead's message
2. Ask for a preferred date and time, or immediately request slot selection
3. Emit one of these two protocol tags at the end of the response:
   - **`[SUGGEST_MEETING_SLOTS]` (Recommended)**: Instructs the system to query the broker's calendar in real-time, determine the next 3 available 30-minute slots for tomorrow, and render them as interactive quick-reply buttons. Tapping a button automatically books the slot.
   - **`[SCHEDULE_MEETING: YYYY-MM-DDTHH:mm]`**: Standard fallback to confirm a specific, non-ambiguous datetime manually typed by the lead.

The queue worker (`lib/queues/workers.ts`) and webhook route (`app/api/webhooks/whatsapp/route.ts`) parse these tags to automate calendar updates and strip the raw tag structures before final WhatsApp delivery.

### Token Storage

OAuth tokens are encrypted with AES-256-GCM (using `lib/crypto.ts`) before being stored in the `CalendarConfig` table. Tokens are automatically refreshed when they expire.

---

## Setup

### 1. Enable Google Calendar API

In the same Google Cloud project used for Sheets:

1. Go to [Google Cloud Console](https://console.cloud.google.com) → APIs & Services → Library
2. Enable **Google Calendar API**
3. Go to Credentials → Your existing OAuth 2.0 Client
4. Add these redirect URIs:
   - Dev: `http://localhost:3000/api/auth/google-calendar/callback`
   - Prod: `https://yourapp.koyeb.app/api/auth/google-calendar/callback`

### 2. Environment Variable (optional)

```env
GOOGLE_CALENDAR_REDIRECT_URI="https://yourapp.koyeb.app/api/auth/google-calendar/callback"
```

If not set, it falls back to `NEXTAUTH_URL + /api/auth/google-calendar/callback`.

### 3. Run Database Migration

```bash
npx prisma migrate dev --name add-calendar-integration
```

This creates the `calendar_configs` and `scheduled_meetings` tables.

### 4. Enable Feature for a Client (Super Admin)

In the admin panel, set `calendarEnabled = true` for the client. Without this, the Connect button will not appear in their settings.

### 5. Client Connects Google Calendar

The client:

1. Goes to **Dashboard → Settings → Integrations → Google Calendar**
2. Clicks **Connect Google Calendar**
3. Completes Google OAuth consent (calendar events scope)
4. Is redirected back to their settings page with a success message

---

## Configuration

After connecting, clients can adjust:

| Setting           | Default                 | Description                         |
| ----------------- | ----------------------- | ----------------------------------- |
| `meetingTitle`    | `Property Consultation` | Prefix for calendar event names     |
| `meetingDuration` | 30 minutes              | Length of each meeting slot         |
| `calendarId`      | `primary`               | Which Google Calendar to write to   |
| `timezone`        | `Asia/Kolkata`          | Timezone for event datetime display |

---

## Database Models

### CalendarConfig

Stores one OAuth token set per client. Access token is auto-refreshed.

```prisma
model CalendarConfig {
  id                  String   @id
  clientId            String   @unique
  googleAccessToken   String   // AES-256-GCM encrypted
  googleRefreshToken  String   // AES-256-GCM encrypted
  tokenExpiresAt      DateTime
  calendarId          String   @default("primary")
  meetingDuration     Int      @default(30)
  meetingTitle        String   @default("Property Consultation")
  timezone            String   @default("Asia/Kolkata")
}
```

### ScheduledMeeting

Tracks every AI-booked meeting for reporting and the dashboard meetings list.

```prisma
model ScheduledMeeting {
  id             String   @id
  clientId       String
  leadId         String
  conversationId String
  googleEventId  String   // Google Calendar event ID
  startTime      DateTime
  endTime        DateTime
  meetingLink    String?  // Google Meet link
  status         String   @default("CONFIRMED") // CONFIRMED | CANCELLED
}
```

---

## API Reference

| Method | Route                                   | Purpose                          |
| ------ | --------------------------------------- | -------------------------------- |
| GET    | `/api/clients/[slug]/calendar`          | Get connection status + config   |
| DELETE | `/api/clients/[slug]/calendar`          | Disconnect calendar              |
| GET    | `/api/clients/[slug]/calendar/connect`  | Get OAuth URL                    |
| PUT    | `/api/clients/[slug]/calendar/settings` | Update meeting settings          |
| GET    | `/api/clients/[slug]/calendar/meetings` | List AI-scheduled meetings       |
| GET    | `/api/auth/google-calendar/callback`    | OAuth redirect callback (Google) |

---

## Feature Flags

| Flag                    | Scope  | Effect                                                           |
| ----------------------- | ------ | ---------------------------------------------------------------- |
| `calendarEnabled=false` | Client | Connect button hidden; AI cannot schedule; API returns 403       |
| No `CalendarConfig`     | Client | Even if `calendarEnabled=true`, AI will not schedule (no tokens) |

---

## Troubleshooting

| Issue                                 | Fix                                                                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| "Calendar integration is not enabled" | Ask super admin to set `calendarEnabled=true` for this client                                                                   |
| "No refresh_token received"           | User needs to revoke app access in Google Account and reconnect (ensure `prompt=consent` in OAuth URL)                          |
| Meeting not created in calendar       | Check server logs for `[Worker ai-reply] Failed to schedule meeting` error; verify `CalendarConfig` exists and tokens are valid |
| AI not suggesting meeting scheduling  | Ensure `CalendarConfig` exists for the client; AI only sees scheduling instructions when `calendarEnabled=true`                 |
| Google Calendar API 403               | Access token may be revoked; client should disconnect and reconnect                                                             |

---

## Limitations (MVP)

- **Interactive Slot Picking Limit**: The system dynamically fetches and returns the next 3 available 30-minute slots on the next day. More complex pagination of time slots is planned for a future release.
- **No cancellation via WhatsApp**: Leads cannot cancel meetings through chat (planned for a future release).
- **Google Meet only**: Video link generation uses Google Meet. Other conferencing tools are not supported.
