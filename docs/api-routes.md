# API Routes Reference

Base URL: `https://yourdomain.com/api`

All protected routes require `Authorization: Bearer <jwt>` or active session cookie.

---

## Authentication

### POST `/api/auth/login`

Login and receive a session JWT.

**Body:**

```json
{ "email": "admin@broker.com", "password": "secret" }
```

**Response:**

```json
{
  "user": {
    "id": "...",
    "name": "...",
    "role": "CLIENT_ADMIN",
    "clientId": "..."
  },
  "token": "eyJ..."
}
```

---

## Admin Routes (SUPER_ADMIN only)

### GET `/api/admin/clients`

List all client accounts.

**Response:**

```json
{
  "clients": [
    {
      "id": "...",
      "name": "Acme Realty",
      "slug": "acme-realty",
      "createdAt": "..."
    }
  ]
}
```

---

### POST `/api/admin/clients`

Create a new client account.

**Body:**

```json
{
  "name": "Acme Realty",
  "slug": "acme-realty",
  "agentName": "Priya",
  "primaryColor": "#1D4ED8",
  "adminEmail": "broker@acmerealty.com",
  "adminPassword": "secure123",
  "adminName": "Rajesh Kumar"
}
```

**Response:** `201 Created` with client object.

---

### PUT `/api/admin/clients/[id]`

Update client settings (logo, colors, agent persona).

### DELETE `/api/admin/clients/[id]`

Soft-delete a client (sets `deletedAt`).

---

## Client: Leads

### GET `/api/clients/[slug]/leads`

List leads for a client.

**Query params:**
| Param | Type | Default | Description |
|---|---|---|---|
| `page` | int | 1 | Pagination page |
| `limit` | int | 50 | Items per page |
| `status` | string | all | Filter by LeadStatus |
| `search` | string | - | Search by name/phone |

**Response:**

```json
{
  "leads": [...],
  "total": 142,
  "page": 1
}
```

---

### POST `/api/clients/[slug]/leads`

Manually create a single lead.

**Body:**

```json
{
  "name": "Suresh Patel",
  "phone": "+919876543210",
  "email": "suresh@email.com",
  "source": "Manual",
  "notes": "Interested in 3BHK"
}
```

**Side effect:** Queues an initial WhatsApp message.

---

### GET `/api/clients/[slug]/leads/[id]`

Get a single lead with their conversation summary.

### PUT `/api/clients/[slug]/leads/[id]`

Update lead status or notes.

---

## Client: Google Sheets Sync

### POST `/api/clients/[slug]/google-sheets`

Configure a Google Sheet for lead import.

**Body:**

```json
{
  "sheetId": "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms",
  "sheetName": "Leads",
  "columnMapping": { "name": 0, "phone": 1, "email": 2, "source": 3 }
}
```

---

### POST `/api/clients/[slug]/google-sheets/sync`

Trigger an immediate sync.

**Response:**

```json
{ "jobId": "sheet-sync-abc123", "status": "queued" }
```

---

## Client: Conversations

### GET `/api/clients/[slug]/conversations`

List conversations (inbox view).

**Query params:**
| Param | Type | Description |
|---|---|---|
| `status` | string | OPEN \| HUMAN \| CLOSED |
| `assignedTo` | string | Agent user ID |
| `page` | int | - |

**Response:**

```json
{
  "conversations": [
    {
      "id": "...",
      "status": "OPEN",
      "lead": { "name": "Suresh", "phone": "+91..." },
      "lastMessage": { "body": "Is parking available?", "timestamp": "..." },
      "assignedAgent": null
    }
  ]
}
```

---

### GET `/api/clients/[slug]/conversations/[id]/messages`

Get message history for a conversation.

**Response:**

```json
{
  "messages": [
    {
      "id": "...",
      "direction": "OUT",
      "sender": "AI",
      "body": "Hi Suresh! Thanks for your interest...",
      "timestamp": "2026-06-19T10:00:00Z"
    },
    {
      "id": "...",
      "direction": "IN",
      "body": "Is parking available?",
      "timestamp": "2026-06-19T10:05:00Z"
    }
  ]
}
```

---

### POST `/api/clients/[slug]/conversations/[id]/messages`

Agent sends a manual message.

**Body:**

```json
{ "body": "Yes, covered parking is available for all units." }
```

**Side effect:** Queues outbound WhatsApp message, sets sender=AGENT.

---

### POST `/api/clients/[slug]/conversations/[id]/takeover`

Toggle human/AI mode.

**Body:**

```json
{ "mode": "HUMAN" } // or "OPEN" to hand back to AI
```

---

### POST `/api/clients/[slug]/conversations/[id]/assign`

Assign conversation to an agent.

**Body:**

```json
{ "agentId": "user_xyz", "note": "Handle this one personally" }
```

---

## Client: Knowledge Base

### GET `/api/clients/[slug]/knowledge-base`

List all KB documents.

### POST `/api/clients/[slug]/knowledge-base`

Create a new KB document.

**Body:**

```json
{
  "title": "Parking & Amenities FAQ",
  "content": "All units come with one covered parking spot..."
}
```

**Side effect:** Queues `embedding-index` job to compute and store vector embedding.

### PUT `/api/clients/[slug]/knowledge-base/[id]`

Update document content (re-queues embedding job).

### DELETE `/api/clients/[slug]/knowledge-base/[id]`

Delete a KB document.

---

## Client: Analytics

### GET `/api/clients/[slug]/analytics`

Dashboard stats.

**Response:**

```json
{
  "totalLeads": 142,
  "newLeadsToday": 8,
  "openConversations": 23,
  "humanTakeovers": 5,
  "avgFirstResponseSeconds": 14,
  "responseRate": 0.87,
  "conversationsByStatus": {
    "OPEN": 18,
    "HUMAN": 5,
    "CLOSED": 119
  }
}
```

---

## Webhooks

### POST `/api/webhooks/whatsapp`

Meta Cloud API inbound webhook. Handles both:

- `GET` — webhook verification (returns hub.challenge)
- `POST` — inbound message events

**Headers:**

```
X-Hub-Signature-256: sha256=<hmac>
```

> This endpoint does NOT require auth. It uses HMAC signature verification per client (matched by `phoneNumberId`).

---

## Client: Users (Agents)

### GET `/api/clients/[slug]/users`

List agents for this client.

### POST `/api/clients/[slug]/users`

Invite a new agent.

**Body:**

```json
{ "name": "Priya", "email": "priya@acmerealty.com", "role": "AGENT" }
```

### DELETE `/api/clients/[slug]/users/[id]`

Remove an agent.

---

## Client: Google Calendar (AI Meeting Scheduling)

### GET `/api/clients/[slug]/calendar`

Returns calendar connection status and configuration.

**Response:**

```json
{
  "enabled": true,
  "connected": true,
  "config": {
    "calendarId": "primary",
    "meetingDuration": 30,
    "meetingTitle": "Property Consultation",
    "timezone": "Asia/Kolkata",
    "createdAt": "2026-06-28T..."
  }
}
```

---

### DELETE `/api/clients/[slug]/calendar`

Disconnect Google Calendar. Removes OAuth tokens and stops AI scheduling.

**Response:** `{ "success": true, "message": "Calendar disconnected" }`

---

### GET `/api/clients/[slug]/calendar/connect`

Returns the Google OAuth URL to redirect the user to for calendar authorization.

**Response:** `{ "url": "https://accounts.google.com/o/oauth2/v2/auth?..." }`

> Requires `calendarEnabled=true` on the client. After user grants access, Google redirects to `/api/auth/google-calendar/callback`.

---

### PUT `/api/clients/[slug]/calendar/settings`

Update calendar configuration.

**Body:**

```json
{
  "meetingDuration": 45,
  "meetingTitle": "Property Site Visit",
  "calendarId": "primary",
  "timezone": "Asia/Kolkata"
}
```

---

### GET `/api/clients/[slug]/calendar/meetings`

List AI-scheduled meetings with lead info.

**Query params:** `status`, `page`, `limit` (max 100)

**Response:**

```json
{
  "meetings": [
    {
      "id": "...",
      "googleEventId": "...",
      "startTime": "2026-06-30T11:00:00Z",
      "endTime": "2026-06-30T11:30:00Z",
      "meetingLink": "https://meet.google.com/abc-defg-hij",
      "status": "CONFIRMED",
      "lead": { "name": "Suresh Patel", "phone": "+91...", "email": null }
    }
  ],
  "total": 12,
  "page": 1
}
```

---

## OAuth Callbacks

### GET `/api/auth/google-calendar/callback`

Google redirects here after the user grants calendar access. Exchanges the authorization code for access + refresh tokens (encrypted, stored in `CalendarConfig`). Redirects user back to their dashboard settings page.

> Not for direct API use — this is the OAuth redirect URI registered in Google Cloud Console.
