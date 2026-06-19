# Claude Code Prompt — Exact Implementation Steps

Use this prompt when asking Claude Code to build the application.

---

## Prompt

```
You are building a multi-tenant WhatsApp lead follow-up SaaS for real estate brokers.

TECH STACK:
- Next.js 14 (App Router) + TypeScript
- PostgreSQL + Prisma ORM + pgvector extension
- Redis + BullMQ for message queues
- NextAuth.js for auth (credentials provider, JWT sessions)
- Meta WhatsApp Cloud API for messaging
- OpenAI GPT-4o + text-embedding-3-small for AI replies
- Google Sheets API for lead import
- Tailwind CSS + shadcn/ui

FOLDER STRUCTURE to create:
auto-whatsapp/
├── apps/web/                        # Next.js app
│   ├── app/
│   │   ├── (auth)/login/page.tsx
│   │   ├── admin/page.tsx
│   │   ├── admin/clients/new/page.tsx
│   │   ├── admin/clients/[id]/page.tsx
│   │   ├── dashboard/[clientSlug]/page.tsx
│   │   ├── dashboard/[clientSlug]/leads/page.tsx
│   │   ├── dashboard/[clientSlug]/conversations/page.tsx
│   │   ├── dashboard/[clientSlug]/conversations/[id]/page.tsx
│   │   ├── dashboard/[clientSlug]/knowledge-base/page.tsx
│   │   └── api/
│   │       ├── auth/[...nextauth]/route.ts
│   │       ├── admin/clients/route.ts
│   │       ├── admin/clients/[id]/route.ts
│   │       ├── clients/[slug]/leads/route.ts
│   │       ├── clients/[slug]/conversations/route.ts
│   │       ├── clients/[slug]/conversations/[id]/messages/route.ts
│   │       ├── clients/[slug]/conversations/[id]/takeover/route.ts
│   │       ├── clients/[slug]/conversations/[id]/assign/route.ts
│   │       ├── clients/[slug]/knowledge-base/route.ts
│   │       ├── clients/[slug]/analytics/route.ts
│   │       ├── clients/[slug]/google-sheets/route.ts
│   │       ├── clients/[slug]/google-sheets/sync/route.ts
│   │       └── webhooks/whatsapp/route.ts
│   ├── components/
│   │   ├── ui/                      # shadcn components
│   │   ├── layout/Sidebar.tsx
│   │   ├── leads/LeadTable.tsx
│   │   ├── conversations/ConversationList.tsx
│   │   ├── conversations/MessageThread.tsx
│   │   ├── conversations/TakeoverToggle.tsx
│   │   └── dashboard/StatCard.tsx
│   ├── lib/
│   │   ├── db.ts                    # Prisma client singleton
│   │   ├── auth.ts                  # NextAuth config
│   │   ├── ai/
│   │   │   ├── embeddings.ts
│   │   │   ├── retrieval.ts
│   │   │   ├── reply.ts
│   │   │   └── handoff.ts
│   │   ├── whatsapp/
│   │   │   ├── client.ts
│   │   │   └── webhook.ts
│   │   ├── google-sheets/
│   │   │   ├── oauth.ts
│   │   │   └── sync.ts
│   │   └── queues/
│   │       ├── index.ts
│   │       ├── outbound-message.ts
│   │       ├── ai-reply.ts
│   │       ├── sheet-sync.ts
│   │       └── embedding-index.ts
│   └── middleware.ts
├── packages/db/
│   └── schema.prisma
├── scripts/
│   └── seed.ts
├── docker-compose.yml
├── turbo.json
└── .env.example

IMPLEMENTATION ORDER - do each step completely before moving to next:

STEP 1: Project scaffolding
- Initialize Turborepo monorepo
- Create Next.js app with TypeScript and Tailwind
- Create packages/db with Prisma
- Set up docker-compose.yml with postgres (pgvector image) and redis
- Create .env.example with all required variables

STEP 2: Database schema
- Write full Prisma schema (see schema below)
- Create initial migration
- Write setup-vector.ts script to enable pgvector and create indexes
- Write seed.ts to create super-admin + sample client

STEP 3: Auth
- Set up NextAuth with credentials provider
- Implement bcrypt password hashing
- JWT encodes: userId, clientId, role
- Write middleware.ts that:
  - Protects /admin/* routes (SUPER_ADMIN only)
  - Protects /dashboard/[slug]/* routes (validates slug matches token clientId)
  - Redirects unauthenticated to /login

STEP 4: Admin client management API
- POST /api/admin/clients — create client + admin user atomically
- GET /api/admin/clients — list all clients
- PUT /api/admin/clients/[id] — update client settings

STEP 5: Admin UI
- Login page (/login) with form
- Admin dashboard (/admin) showing client cards
- Create client form (/admin/clients/new)

STEP 6: Lead CRUD API
- GET/POST /api/clients/[slug]/leads
- GET/PUT /api/clients/[slug]/leads/[id]
- All queries must filter by clientId from JWT

STEP 7: Google Sheets sync
- POST /api/clients/[slug]/google-sheets — save sheet config
- POST /api/clients/[slug]/google-sheets/sync — trigger sync
- Implement sync.ts: fetch rows, normalize via columnMapping, upsert leads
- Enqueue outbound-message job for new leads

STEP 8: Queue infrastructure
- Set up BullMQ with Redis connection
- Create queue definitions for: outbound-message, ai-reply, sheet-sync, embedding-index
- Implement worker handlers (can run in-process for MVP)

STEP 9: WhatsApp send/receive
- Implement whatsapp/client.ts with sendMessage() function hitting Meta Cloud API
- Implement webhook route: verify HMAC, parse message, store in DB, enqueue ai-reply
- Implement outbound-message worker that calls sendMessage()

STEP 10: AI reply
- Implement embeddings.ts to embed KB docs using text-embedding-3-small
- Implement retrieval.ts to similarity-search via pgvector for a given client + query
- Implement reply.ts to compose prompt and call GPT-4o
- Implement handoff.ts to detect phrases like "talk to human", "call me", "urgent"
- Implement ai-reply worker: retrieve → generate → check handoff → store message → enqueue outbound

STEP 11: Conversation UI
- Conversation inbox page with list + split view
- Message thread with chat bubbles
- Takeover toggle button
- Agent assignment dropdown
- Manual reply input (visible in HUMAN mode)

STEP 12: Knowledge base UI
- KB doc list page
- Create/edit doc page with markdown editor
- DELETE doc with confirmation

STEP 13: Analytics
- GET /api/clients/[slug]/analytics endpoint
- Dashboard overview page with stat cards and charts

STEP 14: Polish
- Add loading states, error boundaries
- Add toast notifications
- Ensure mobile responsive layout

PRISMA SCHEMA TO USE:
[See docs/database-schema.md for full schema]

IMPORTANT RULES:
- Every DB query must filter by clientId
- Never expose another client's data in any response
- WhatsApp access tokens must never be logged
- AI replies must only use the requesting client's KB documents
- When conversation status is HUMAN, do NOT generate AI replies
- All phone numbers stored in E.164 format
- Dedup leads by (clientId, phone)
```

---

## Key Implementation Snippets

### Multi-tenant Middleware

```typescript
// apps/web/middleware.ts
import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const token = await getToken({ req: request });
  const { pathname } = request.nextUrl;

  // Not logged in
  if (!token && !pathname.startsWith("/login")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Admin routes: SUPER_ADMIN only
  if (pathname.startsWith("/admin") && token?.role !== "SUPER_ADMIN") {
    return NextResponse.redirect(
      new URL("/dashboard/" + token?.clientSlug, request.url),
    );
  }

  // Dashboard routes: validate slug matches token
  const slugMatch = pathname.match(/^\/dashboard\/([^\/]+)/);
  if (slugMatch) {
    const urlSlug = slugMatch[1];
    if (token?.role !== "SUPER_ADMIN" && token?.clientSlug !== urlSlug) {
      return NextResponse.redirect(
        new URL("/dashboard/" + token?.clientSlug, request.url),
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/dashboard/:path*",
    "/api/clients/:path*",
    "/api/admin/:path*",
  ],
};
```

### AI Reply Worker

```typescript
// apps/web/lib/queues/ai-reply.ts
import { Worker } from "bullmq";
import { prisma } from "../db";
import { searchKnowledgeBase } from "../ai/retrieval";
import { generateReply } from "../ai/reply";
import { detectHandoff } from "../ai/handoff";
import { outboundQueue } from "./index";

export const aiReplyWorker = new Worker(
  "ai-reply",
  async (job) => {
    const { conversationId, incomingMessage } = job.data;

    const conversation = await prisma.conversation.findUniqueOrThrow({
      where: { id: conversationId },
      include: {
        messages: { orderBy: { timestamp: "asc" }, take: 10 },
        client: true,
        lead: true,
      },
    });

    // Don't reply if human has taken over
    if (conversation.status === "HUMAN") return;

    // Retrieve relevant KB docs
    const relevantDocs = await searchKnowledgeBase(
      conversation.clientId,
      incomingMessage,
    );

    // Detect if user wants human agent
    const needsHandoff = detectHandoff(incomingMessage);
    if (needsHandoff) {
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { status: "HUMAN" },
      });
      // Notify agents via push/email here
      return;
    }

    // Generate AI reply
    const reply = await generateReply({
      client: conversation.client,
      lead: conversation.lead,
      history: conversation.messages,
      context: relevantDocs,
      userMessage: incomingMessage,
    });

    // Store AI message
    const message = await prisma.message.create({
      data: {
        conversationId,
        direction: "OUT",
        sender: "AI",
        body: reply,
      },
    });

    // Queue for sending
    await outboundQueue.add("send", {
      clientId: conversation.clientId,
      phone: conversation.lead.phone,
      body: reply,
    });
  },
  { connection: { url: process.env.REDIS_URL } },
);
```

### WhatsApp Webhook Handler

```typescript
// apps/web/app/api/webhooks/whatsapp/route.ts
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { aiReplyQueue } from "@/lib/queues";

// Webhook verification (GET)
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  // Find client by verify token
  const config = await prisma.whatsAppConfig.findFirst({
    where: { webhookSecret: token },
  });

  if (mode === "subscribe" && config) {
    return new Response(challenge);
  }
  return new Response("Forbidden", { status: 403 });
}

// Inbound messages (POST)
export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  const payload = JSON.parse(body);
  const phoneNumberId =
    payload?.entry?.[0]?.changes?.[0]?.value?.metadata?.phone_number_id;

  // Find client by phoneNumberId
  const config = await prisma.whatsAppConfig.findFirst({
    where: { phoneNumberId },
  });
  if (!config) return NextResponse.json({ ok: true }); // ignore unknown numbers

  // Verify HMAC
  const expected =
    "sha256=" +
    crypto
      .createHmac("sha256", config.webhookSecret)
      .update(body)
      .digest("hex");
  if (signature !== expected) {
    return new Response("Unauthorized", { status: 401 });
  }

  // Parse message
  const msg = payload.entry[0].changes[0].value.messages?.[0];
  if (!msg || msg.type !== "text") return NextResponse.json({ ok: true });

  const fromPhone = "+" + msg.from;
  const messageText = msg.text.body;

  // Find or create lead + conversation
  let lead = await prisma.lead.findUnique({
    where: { clientId_phone: { clientId: config.clientId, phone: fromPhone } },
  });

  if (!lead) {
    lead = await prisma.lead.create({
      data: {
        clientId: config.clientId,
        name: fromPhone,
        phone: fromPhone,
        source: "WhatsApp",
      },
    });
  }

  let conversation = await prisma.conversation.findUnique({
    where: { leadId: lead.id },
  });
  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: { leadId: lead.id, clientId: config.clientId },
    });
  }

  // Store incoming message
  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      direction: "IN",
      body: messageText,
      waMessageId: msg.id,
    },
  });

  // Update conversation lastMessageAt
  await prisma.conversation.update({
    where: { id: conversation.id },
    data: { lastMessageAt: new Date() },
  });

  // Enqueue AI reply
  await aiReplyQueue.add("reply", {
    conversationId: conversation.id,
    incomingMessage: messageText,
  });

  return NextResponse.json({ ok: true });
}
```
