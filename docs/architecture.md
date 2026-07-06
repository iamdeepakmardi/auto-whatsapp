# Architecture Overview (Free Stack)

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser / Client                         │
│                    Next.js 14 (App Router)                      │
│   Admin Panel  │  Broker Dashboard  │  Conversation Inbox      │
│                │                    │  ← Supabase Realtime      │
└──────────────────────────────────────────────────────────────────┘
                              │ HTTPS (Koyeb)
┌────────────────────────────▼────────────────────────────────────┐
│                    Next.js API Routes                           │
│   /api/admin  │  /api/clients  │  /api/webhooks/whatsapp       │
│               │                │  /api/cron/*                  │
│               │                │  /api/auth/google-calendar/*  │
└──────┬────────────────────────────────────────┬─────────────────┘
       │                                        │
┌──────▼──────────────────────┐   ┌─────────────▼───────────────┐
│  Supabase (PostgreSQL 15)   │   │      pg-boss Workers        │
│  + pgvector                 │   │  outbound-message           │
│  + Realtime                 │   │  ai-reply                   │
│  + Storage                  │   │  sheet-sync                 │
└─────────────────────────────┘   │  embedding-index            │
                                  └──────────┬──────────────────┘
                                             │
           ┌──────────────────────┬──────────┼──────────────┬──────────────┐
           │                      │          │              │              │
┌──────────▼──────┐  ┌────────────▼──┐  ┌───▼────────┐  ┌─▼──────────────┐  ┌─▼──────────────┐
│ Meta WhatsApp   │  │  Groq API     │  │ HuggingFace│  │ Google Sheets  │  │ Google Calendar│
│ Cloud API       │  │  Llama 3.3 70B│  │ Embeddings │  │ API            │  │ API (OAuth2)   │
│ (free webhook)  │  │  (free tier)  │  │ (free)     │  │ (free)         │  │ (free)         │
└─────────────────┘  └───────────────┘  └────────────┘  └────────────────┘  └────────────────┘

                    ┌──────────────────────┐
                    │  cron-job.org (free) │
                    │  → /api/cron/sync    │
                    │  → /api/health       │
                    └──────────────────────┘
```

## Free Stack Summary

| Layer          | Technology                    | Why                          |
| -------------- | ----------------------------- | ---------------------------- |
| Frontend + API | Next.js 14 (App Router)       | Single codebase              |
| Hosting        | Koyeb free nano               | Always-on (no sleep)         |
| Database       | Supabase PostgreSQL           | Free + pgvector + Realtime   |
| Real-time      | Supabase Realtime             | Replaces Socket.io           |
| Job Queue      | pg-boss                       | PostgreSQL-based, no Redis   |
| Cron           | cron-job.org                  | Calls API endpoints for free |
| AI (LLM)       | Groq (Llama 3.3 70B)          | Free tier, very fast         |
| Embeddings     | HuggingFace API               | Free, `all-MiniLM-L6-v2`     |
| WhatsApp       | Meta Cloud API                | Free sending + webhook       |
| Lead Import    | Google Sheets API + CSV paste | Both methods                 |
| File Storage   | Supabase Storage              | 1 GB free                    |
| **Calendar**   | **Google Calendar API**       | **Free, OAuth2 per client**  |

## What Was Removed vs v1 Plan

| Removed        | Replaced With      | Saving                        |
| -------------- | ------------------ | ----------------------------- |
| Redis + BullMQ | pg-boss            | No Redis cost                 |
| Socket.io      | Supabase Realtime  | Works on serverless           |
| OpenAI         | Groq + HuggingFace | $0/month                      |
| Vercel         | Koyeb              | No sleep, no Socket.io limits |

## Multi-Tenancy Design

- **Single database**, all rows tagged with `clientId`
- **Row-level isolation**: every query filters by `clientId`
- **JWT token** embeds `clientId` and `role`
- **Next.js middleware** validates client slug in URL matches token's `clientId`
- **WhatsApp**: each client has their own `phoneNumberId` stored in `WhatsAppConfig`
- **AI**: each client's knowledge base is only searched for that client's conversations
- **Quota enforcement**: every write operation checks client limits from `Client` model

## Request Lifecycle — Inbound WhatsApp Message

```
1. Meta sends POST /api/webhooks/whatsapp
2. Verify HMAC signature using client's webhookSecret
3. Identify client by phoneNumberId
4. Parse message → store in Message table (direction=IN)
5. Check conversation.status:
   - If HUMAN → notify assigned agent via Supabase Realtime only (no AI)
   - If OPEN → insert ai-reply job via pg-boss
6. pg-boss ai-reply worker:
   a. Fetch last 10 messages for context
   b. Embed user message via HuggingFace API
   c. Similarity search KnowledgeBaseDoc for this client (pgvector) - includes imageUrl and videoUrl in RAG search context
   d. Detect handoff intent (keywords + LLM)
   e. If handoff → set status=HUMAN, broadcast to Supabase Realtime
   f. Check if CalendarConfig exists for this client (calendarEnabled flag)
   g. If no handoff → call Groq API.
      - If calendarEnabled: prompt includes scheduling instructions; AI may emit [SCHEDULE_MEETING: datetime]
      - Prompt also instructs agent to append [SEND_IMAGE: <url>] or [SEND_VIDEO: <url>] tags for media
   h. Parse [SCHEDULE_MEETING: datetime] tag from AI reply:
      - Parse datetime → call Google Calendar API to create event with Meet link
      - Save ScheduledMeeting record in DB
      - Append formatted meeting confirmation to the reply text
   i. Parse [SEND_IMAGE:] and [SEND_VIDEO:] tags from reply. Extract URLs, strip tags from text.
   j. Store AI reply as Message (OUT) in DB with mediaUrl/mediaType columns populated.
   k. Insert outbound-message job (including media properties) via pg-boss
7. pg-boss outbound-message worker → POST to Meta Cloud API
8. Supabase Realtime broadcasts new message to client browser
```

## Request Lifecycle — Lead Import (CSV Paste)

```
1. User pastes CSV text in UI → Papa Parse detects columns
2. User maps columns to: name, phone, email, source, notes
3. User clicks "Import" → POST /api/clients/[slug]/leads/import
4. Server normalizes phone numbers to E.164
5. Upsert leads (dedup by phone per client)
6. Check client.maxLeads quota before inserting
7. For each new lead → insert outbound-message job (initial greeting)
8. Return import summary: { imported: 45, skipped: 3, errors: 2 }
```

## Supabase Realtime — How Conversations Update

```typescript
// Client subscribes to their client's conversation channel
const channel = supabase
  .channel(`client:${clientSlug}`)
  .on(
    "postgres_changes",
    {
      event: "INSERT",
      schema: "public",
      table: "messages",
      filter: `client_id=eq.${clientId}`,
    },
    (payload) => {
      updateConversationThread(payload.new);
    },
  )
  .subscribe();
```

No Socket.io server needed. Supabase handles all of this on their infrastructure.

## Admin Quota Enforcement Pattern

```typescript
// Runs before every Lead create
async function checkLeadQuota(clientId: string) {
  const client = await prisma.client.findUniqueOrThrow({
    where: { id: clientId },
  });

  if (!client.isActive) throw new Error("Client account is disabled");
  if (client.expiresAt && client.expiresAt < new Date())
    throw new Error("Client plan expired");

  if (client.maxLeads !== null) {
    const count = await prisma.lead.count({ where: { clientId } });
    if (count >= client.maxLeads)
      throw new Error(`Lead limit reached (${client.maxLeads})`);
  }
}
```

## Folder Structure

```
auto-whatsapp/
├── apps/web/
│   ├── app/
│   │   ├── (auth)/login/
│   │   ├── admin/                  # Super-admin panel
│   │   ├── dashboard/[clientSlug]/ # Per-client broker dashboard
│   │   └── api/
│   │       ├── auth/
│   │       ├── admin/
│   │       ├── clients/[slug]/
│   │       ├── webhooks/whatsapp/
│   │       └── cron/               # Called by cron-job.org
│   ├── components/
│   ├── lib/
│   │   ├── ai/
│   │   │   ├── groq.ts             # Groq API client
│   │   │   ├── embeddings.ts       # HuggingFace embeddings
│   │   │   ├── retrieval.ts        # pgvector search
│   │   │   ├── reply.ts            # Build prompt + call Groq
│   │   │   └── handoff.ts          # Detect human takeover intent
│   │   ├── whatsapp/
│   │   │   ├── client.ts           # Meta Cloud API
│   │   │   └── webhook.ts          # HMAC verify + parse
│   │   ├── google-sheets/
│   │   │   └── sync.ts             # Sheets API + column mapping
│   │   ├── csv/
│   │   │   └── import.ts           # CSV parse + normalize
│   │   ├── queues/
│   │   │   ├── boss.ts             # pg-boss singleton
│   │   │   ├── outbound.ts         # Send WhatsApp worker
│   │   │   ├── ai-reply.ts         # AI reply worker
│   │   │   ├── sheet-sync.ts       # Sheets sync worker
│   │   │   └── embeddings.ts       # Embed KB doc worker
│   │   ├── quotas.ts               # Quota check helpers
│   │   └── db.ts                   # Prisma client singleton
│   └── middleware.ts               # Auth + tenant isolation
├── packages/db/
│   └── schema.prisma
├── scripts/
│   └── seed.ts
├── docker-compose.yml              # Local dev only
├── Dockerfile                      # For Koyeb deployment
└── .env.example
```
