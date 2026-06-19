# Architecture Overview

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser / Client                         │
│                    Next.js (App Router)                         │
│   Admin Panel  │  Broker Dashboard  │  Conversation Inbox      │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTPS
┌────────────────────────────▼────────────────────────────────────┐
│                    Next.js API Routes                           │
│   /api/admin  │  /api/clients  │  /api/webhooks/whatsapp       │
└──────┬────────────────────────────────────────┬─────────────────┘
       │                                        │
┌──────▼──────┐   ┌─────────────┐   ┌──────────▼──────────────┐
│  PostgreSQL  │   │    Redis    │   │      BullMQ Workers     │
│  + pgvector  │   │   (cache +  │   │  outbound-message       │
│             │   │    queues)  │   │  ai-reply               │
└─────────────┘   └─────────────┘   │  sheet-sync             │
                                    │  embedding-index         │
                                    └──────────┬───────────────┘
                                               │
              ┌────────────────────────────────┼───────────────┐
              │                                │               │
  ┌───────────▼───────┐     ┌──────────────────▼──┐   ┌───────▼───────┐
  │  Meta WhatsApp    │     │    OpenAI API        │   │  Google Sheets │
  │  Cloud API        │     │  GPT-4o + Embeddings │   │  API           │
  └───────────────────┘     └─────────────────────┘   └───────────────┘
```

## Multi-Tenancy Design

- **Single database**, all rows tagged with `clientId`
- **Row-level isolation**: every query filters by `clientId`
- **JWT token** embeds `clientId` and `role`
- **Next.js middleware** validates client slug in URL matches token's `clientId`
- **WhatsApp**: each client has their own `phoneNumberId` and `accessToken` stored in `WhatsAppConfig`

## Request Lifecycle — Inbound WhatsApp Message

```
1. Meta sends POST /api/webhooks/whatsapp
2. Verify HMAC signature using client's webhookSecret
3. Identify client by phoneNumberId
4. Parse message → store in Message table (direction=IN)
5. Check conversation.status:
   - If HUMAN → notify assigned agent only (no AI)
   - If OPEN → enqueue ai-reply job
6. ai-reply worker:
   a. Fetch last N messages for context
   b. Similarity search KnowledgeBaseDoc for this client
   c. Build prompt → call GPT-4o
   d. Detect handoff intent → if yes, set status=HUMAN, notify agent
   e. If no handoff → store AI reply as Message (direction=OUT)
   f. Enqueue outbound-message job
7. outbound-message worker → POST to Meta Cloud API
```

## Request Lifecycle — New Lead from Google Sheets

```
1. Admin triggers sync (or cron job fires)
2. sheet-sync job reads rows from Google Sheet
3. For each row:
   a. Normalize columns using client's columnMapping
   b. Upsert Lead (dedup by phone number)
   c. If new lead → enqueue outbound-message job (initial greeting)
4. Initial message uses client's configured greeting template
```

## Folder Structure

```
auto-whatsapp/
├── apps/
│   └── web/
│       ├── app/                    # Next.js App Router
│       │   ├── (auth)/login/
│       │   ├── admin/
│       │   └── dashboard/[clientSlug]/
│       ├── components/             # Shared UI components
│       ├── lib/
│       │   ├── ai/                 # LLM + RAG
│       │   ├── whatsapp/           # Meta API client
│       │   ├── google-sheets/      # Sheets sync
│       │   ├── queues/             # BullMQ queue definitions
│       │   └── db.ts               # Prisma client singleton
│       ├── middleware.ts           # Auth + tenant isolation
│       └── next.config.js
├── packages/
│   └── db/
│       ├── schema.prisma
│       └── migrations/
├── scripts/
│   └── seed.ts                    # Bootstrap super-admin + test client
├── docker-compose.yml
├── turbo.json
└── .env.example
```
