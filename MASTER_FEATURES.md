# 🏢 Auto-WhatsApp: Complete Architecture & Master Feature Specification

Auto-WhatsApp is an enterprise-grade, multi-tenant AI automation platform engineered specifically for real estate brokerages, property developers, and sales agencies. It replaces manual lead response with an autonomous 24/7 AI sales assistant on WhatsApp powered by RAG (Retrieval-Augmented Generation), vector databases, background task queues, and native Google Calendar/Sheets integrations.

---

## 📑 Table of Contents

1. [Executive Summary & Core Value Proposition](#1-executive-summary--core-value-proposition)
2. [High-Level Architecture & Tech Stack](#2-high-level-architecture--tech-stack)
3. [Database Schema & Data Models](#3-database-schema--data-models)
4. [AI & RAG Engine (Retrieval-Augmented Generation)](#4-ai--rag-engine-retrieval-augmented-generation)
5. [WhatsApp Cloud API & Webhook Processing](#5-whatsapp-cloud-api--webhook-processing)
6. [Async Queue & Worker Subsystem (pg-boss)](#6-async-queue--worker-subsystem-pg-boss)
7. [Google Calendar & Automated Site Visit Booking](#7-google-calendar--automated-site-visit-booking)
8. [Google Sheets & CSV Lead Synchronization](#8-google-sheets--csv-lead-synchronization)
9. [Multi-Tenant Super Admin & Client Quota Management](#9-multi-tenant-super-admin--client-quota-management)
10. [Client Dashboard & Live Agent Inbox](#10-client-dashboard--live-agent-inbox)
11. [Security, Encryption & Rate Limiting](#11-security-encryption--rate-limiting)
12. [API Route Catalog & Background Crons](#12-api-route-catalog--background-crons)
13. [CLI Scripts & Operations](#13-cli-scripts--operations)

---

## 1. Executive Summary & Core Value Proposition

| Problem in Real Estate Sales | Auto-WhatsApp Solution |
| :--- | :--- |
| **Lead Decay**: 70%+ of property leads go cold when response time exceeds 10 minutes. | **Sub-5-Second Replies**: 24/7 autonomous engagement via WhatsApp Cloud API. |
| **Hallucinated Property Info**: Standard AI models invent fake prices or amenities. | **pgvector RAG**: Strict adherence to verified Knowledge Base inventory documents. |
| **Manual Media Distribution**: Agents spend hours sending brochures & photos. | **Contextual Media Cards**: Automatic delivery of images & video walkthroughs upon lead request. |
| **Complex Scheduling**: Endless back-and-forth messages to book site visits. | **Google Calendar Sync**: AI proposes available slots and books confirmed Google Meet/Site Visit events. |
| **Lead Drop-off on Complex Cases**: Bots get stuck when leads want negotiation. | **Human-in-the-Loop Takeover**: Auto-detection of human handoff intent and live agent inbox. |

---

## 2. High-Level Architecture & Tech Stack

```mermaid
flowchart TB
    subgraph LeadChannel ["WhatsApp Lead Channel"]
        Customer["Customer WhatsApp"]
        MetaAPI["Meta WhatsApp Cloud API"]
    end

    subgraph CoreBackend ["Next.js 16 / Bun App Server"]
        Webhook["/api/webhooks/whatsapp"]
        REST["Tenant & Admin REST APIs"]
        Dashboard["Next.js App Router (React 19, Tailwind v4)"]
    end

    subgraph DataQueue ["Persistence & Queue Layer"]
        Postgres[("PostgreSQL 16 + pgvector")]
        PGBoss["pg-boss Async Job Queue"]
        SupabaseStorage["Supabase Media Bucket"]
    end

    subgraph WorkersEngine ["Background Worker Service"]
        WorkerProcess["scripts/run-workers.ts"]
        AIReplyWorker["Worker: ai-reply (RAG + Groq LLM)"]
        OutboundWorker["Worker: outbound-message (Meta Client)"]
    end

    subgraph ExternalIntegrations ["Third-Party Integrations"]
        Groq["Groq API (openai/gpt-oss-20b)"]
        HF["HuggingFace (all-MiniLM-L6-v2 Embeddings)"]
        GCalendar["Google Calendar API v3"]
        GSheets["Google Sheets API v4"]
    end

    Customer <--> MetaAPI
    MetaAPI --> Webhook
    Webhook --> Postgres
    Webhook --> PGBoss
    PGBoss --> WorkerProcess
    WorkerProcess --> AIReplyWorker
    AIReplyWorker --> HF
    AIReplyWorker --> Postgres
    AIReplyWorker --> Groq
    AIReplyWorker --> GCalendar
    AIReplyWorker --> PGBoss
    PGBoss --> OutboundWorker
    OutboundWorker --> MetaAPI
    Dashboard <--> REST
    REST <--> Postgres
    REST <--> GSheets
    REST <--> SupabaseStorage
```

### Technology Breakdown
- **Runtime & Package Manager**: [Bun](https://bun.sh/) + Node.js environment
- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **Database & Vector Store**: PostgreSQL with `pgvector` extension via Prisma ORM
- **Task Queue**: `pg-boss` (Postgres-backed transactional job queue)
- **AI / LLM**: Groq Cloud API (`openai/gpt-oss-20b` with automated fallback handling)
- **Vector Embeddings**: HuggingFace Inference API (`sentence-transformers/all-MiniLM-L6-v2`, 384 dimensions)
- **Authentication**: NextAuth.js (v4) with JWT session strategy & role-based access control
- **Storage**: Supabase Storage for document and media uploads
- **Styling**: Tailwind CSS v4 + Lucide React icons

---

## 3. Database Schema & Data Models

Defined in [`prisma/schema.prisma`](file:///home/belikedeep/dev/auto-whatsapp/prisma/schema.prisma):

```
├── Client (Tenants with custom quotas, branding, AI models, and feature flags)
├── User (SUPER_ADMIN, CLIENT_ADMIN, AGENT)
├── Lead (E.164 phone deduplication, status pipeline, custom metadata, notes)
├── Conversation (State: OPEN, HUMAN, CLOSED, lastMessageAt tracking)
├── Message (Direction: IN/OUT, Sender: AI/AGENT/SYSTEM, Media support, Meta IDs)
├── KnowledgeBaseDoc (pgvector 384-dim embeddings, imageUrls, videoUrls)
├── WhatsAppConfig (phoneNumberId, wabaId, accessToken, greetingTemplate)
├── AgentAssignment (Multi-agent conversation dispatch and assignment)
├── GoogleSheetSync (Sheet ID, auto-polling sync, column mappings)
├── CalendarConfig (AES-256 encrypted Google OAuth tokens, meeting durations, timezone)
└── ScheduledMeeting (Google Calendar event IDs, Google Meet links, confirmation status)
```

---

## 4. AI & RAG Engine (Retrieval-Augmented Generation)

### 1. Vector Search & Knowledge Base Retrieval ([`lib/ai/retrieval.ts`](file:///home/belikedeep/dev/auto-whatsapp/lib/ai/retrieval.ts))
- Converts incoming queries to 384-dimensional embeddings via HuggingFace `all-MiniLM-L6-v2`.
- Executes native PostgreSQL vector cosine similarity:
  $$\text{Similarity} = 1 - (\text{embedding} \Leftrightarrow \text{query\_vector})$$
- Filters documents by a minimum similarity threshold ($> 0.40$) to prevent irrelevant context injection.
- Formats retrieved text, image URLs, and video URLs into a structured prompt context block.

### 2. Conversational Generation ([`lib/ai/reply.ts`](file:///home/belikedeep/dev/auto-whatsapp/lib/ai/reply.ts))
- **Dynamic Persona**: Uses client-defined agent persona names (e.g., *Priya*, *Alex*).
- **Lead Context Injection**: Injects specific property interests and ad campaign metadata from `lead.notes`.
- **WhatsApp Optimization**: Plain text output without markdown asterisks, maximum 2–3 concise sentences, minimal natural emojis.
- **Consultative Sales Qualification**: Proactively asks one qualification question per turn (budget, move-in timeframe, BHK configuration).
- **Multilingual / Indian Regional Adaptation**: Automatically responds to English, Hindi, Hinglish, Benglish, etc.
- **Multimodal Tag Output**: Emits `[SEND_IMAGE: <url>]` and `[SEND_VIDEO: <url>]` when leads ask for visual media.
- **Slot Suggestion & Booking Tags**: Emits `[SUGGEST_MEETING_SLOTS]` or `[SCHEDULE_MEETING: <datetime>]` when calendar scheduling is enabled.

### 3. Handoff Intent Detection ([`lib/ai/handoff.ts`](file:///home/belikedeep/dev/auto-whatsapp/lib/ai/handoff.ts))
- Evaluates incoming messages with heuristic and regex-based intent classification.
- Triggers instant handoff on queries like: *"talk to human"*, *"connect to agent"*, *"real person"*, *"manager se baat karo"*, *"call me"*, or expressions of frustration.

---

## 5. WhatsApp Cloud API & Webhook Processing

Handled in [`app/api/webhooks/whatsapp/route.ts`](file:///home/belikedeep/dev/auto-whatsapp/app/api/webhooks/whatsapp/route.ts) and [`lib/whatsapp/client.ts`](file:///home/belikedeep/dev/auto-whatsapp/lib/whatsapp/client.ts):

- **HMAC SHA-256 Webhook Verification**: Validates Meta webhook challenge signatures against the client's `webhookSecret`.
- **Lead Ingestion & Deduplication**: Normalizes phone numbers to E.164 and creates/updates `Lead` records.
- **Click-to-WhatsApp (CTWA) Ad Tracking**: Extracts Facebook/Instagram ad referral data (`headline`, `body`, `source_id`) and stores it directly in `lead.notes` and `lead.metadata`.
- **Inbound Media Ingestion**: Downloads inbound audio, images, and documents from Meta servers and mirrors them to Supabase Storage.
- **Interactive Button Click Handling**: Catches slot booking button clicks (e.g. `book_slot:2026-08-20T11:00`) and dispatches instant meeting booking workflows.
- **Initial Welcome Greeting**: Automatically fires customizable client greeting templates to first-time leads.

---

## 6. Async Queue & Worker Subsystem (pg-boss)

Implemented in [`lib/queues/boss.ts`](file:///home/belikedeep/dev/auto-whatsapp/lib/queues/boss.ts) and [`lib/queues/workers.ts`](file:///home/belikedeep/dev/auto-whatsapp/lib/queues/workers.ts):

### Queue 1: `ai-reply`
- Evaluates conversation state (skips AI if conversation status is `HUMAN`).
- Runs RAG retrieval, query enrichment for short follow-ups, and Groq LLM completion.
- Handles calendar slot availability lookups for tomorrow/upcoming days.
- Triggers Google Calendar event creation when a meeting time is finalized.
- Splits response text and media attachments into discrete messages and queues them for delivery.

### Queue 2: `outbound-message`
- Dispatches messages to Meta Graph API with exponential retry logic (`retryLimit: 3`, `retryDelay: 10s`).
- Supports plain text, interactive quick-reply button lists, and media payloads (images, videos, PDFs).
- Updates database `Message` records with Meta's official `waMessageId` for delivery status tracking.

---

## 7. Google Calendar & Automated Site Visit Booking

Implemented in [`lib/calendar/google-calendar.ts`](file:///home/belikedeep/dev/auto-whatsapp/lib/calendar/google-calendar.ts):

- **OAuth 2.0 Integration**: Multi-tenant OAuth connection with encrypted token storage ([`lib/crypto.ts`](file:///home/belikedeep/dev/auto-whatsapp/lib/crypto.ts) AES-256-GCM).
- **Free/Busy Slot Calculation**: Queries Google Calendar `freeBusy` API across working hours (9:00 AM – 6:00 PM) to find unconflicted slots in the client's timezone.
- **Event Creation**: Automatically creates Google Calendar events, adds lead attendee emails, and generates native **Google Meet** video conference links.
- **Interactive WhatsApp Slot Selection**: Sends 3 available slots as interactive WhatsApp buttons so leads can confirm with one tap.
- **Automated Meeting Reminders**: Background cron ([`app/api/cron/meeting-reminders/route.ts`](file:///home/belikedeep/dev/auto-whatsapp/app/api/cron/meeting-reminders/route.ts)) sends WhatsApp reminder messages to leads 1 hour before scheduled consultations.

---

## 8. Google Sheets & CSV Lead Synchronization

Implemented in [`app/api/clients/[slug]/google-sheets/route.ts`](file:///home/belikedeep/dev/auto-whatsapp/app/api/clients/[slug]/google-sheets/route.ts) and [`app/api/clients/[slug]/leads/import/route.ts`](file:///home/belikedeep/dev/auto-whatsapp/app/api/clients/[slug]/leads/import/route.ts):

- **Google Sheets Live Sync**: Connects to public or service-account Google Sheets, mapping custom columns (`Name`, `Phone`, `Email`, `Source`, `Notes`).
- **Periodic Sheet Polling Cron**: [`app/api/cron/sheet-sync/route.ts`](file:///home/belikedeep/dev/auto-whatsapp/app/api/cron/sheet-sync/route.ts) regularly polls connected sheets for new lead rows without duplicate insertions.
- **Bulk CSV Upload**: Supports client-side or API-driven CSV ingestion using `papaparse` with client lead quota enforcement.

---

## 9. Multi-Tenant Super Admin & Client Quota Management

Admin interface in [`app/admin/page.tsx`](file:///home/belikedeep/dev/auto-whatsapp/app/admin/page.tsx) and [`app/admin/clients/[id]/page.tsx`](file:///home/belikedeep/dev/auto-whatsapp/app/admin/clients/[id]/page.tsx):

- **Tenant Provisioning**: Super admins can create new brokerage clients with unique URL slugs (`/dashboard/acme-realty`).
- **Feature Flagging**: Per-tenant toggle switches for:
  - AI Assistant (`aiEnabled`)
  - WhatsApp Integration (`whatsappEnabled`)
  - Google Sheets Sync (`sheetsEnabled`)
  - CSV Import (`csvImportEnabled`)
  - Google Calendar Booking (`calendarEnabled`)
- **Quota Enforcements ([`lib/quotas.ts`](file:///home/belikedeep/dev/auto-whatsapp/lib/quotas.ts))**:
  - `maxLeads`: Maximum leads allowed per workspace.
  - `maxAgents`: Maximum human agent seats.
  - `maxKBDocs`: Maximum Knowledge Base documents.
  - `maxStorageMB`: Maximum media upload storage.
- **Tenant Lifecycle**: Set workspace expiration dates (`expiresAt`), master activation toggles (`isActive`), and private billing notes.

---

## 10. Client Dashboard & Live Agent Inbox

Client interfaces under [`app/dashboard/[clientSlug]/`](file:///home/belikedeep/dev/auto-whatsapp/app/dashboard/[clientSlug]/):

1. **Analytics Dashboard (`/page.tsx`)**:
   - Total Leads, Contacted Leads, Qualified Leads, Converted Leads.
   - Lead conversion rate metrics and 7-day conversation activity graphs.
2. **Lead Pipeline & CRM (`/leads/page.tsx`)**:
   - Filter by status (`NEW`, `CONTACTED`, `QUALIFIED`, `LOST`, `CONVERTED`).
   - Manual lead creation, CSV import, lead notes management, and direct chat launch.
3. **Omnichannel Live Chat Inbox (`/conversations/page.tsx`)**:
   - Real-time conversation viewer with message history.
   - One-click **Human Takeover / AI Resume** toggle.
   - Human agent manual message composition.
   - Agent assignment selector for multi-agent teams.
4. **Knowledge Base Manager (`/knowledge-base/page.tsx`)**:
   - Create, edit, and delete property listings.
   - Automatic vector embedding generation on save.
   - Direct upload of photo and video URLs.
5. **Settings & Integrations (`/settings/page.tsx`)**:
   - Meta WhatsApp Cloud API credentials configuration.
   - AI Persona name and LLM Model selection (`openai/gpt-oss-20b` or custom models).
   - Custom System Prompt overrides.
   - Google Calendar OAuth connection button.
   - Team agent user management and invite system.
   - Brand customization (primary hex color and logo upload).

---

## 11. Security, Encryption & Rate Limiting

- **Credential Encryption ([`lib/crypto.ts`](file:///home/belikedeep/dev/auto-whatsapp/lib/crypto.ts))**: Sensitive access tokens (Google OAuth refresh/access tokens, WhatsApp API keys) are encrypted at rest using AES-256-GCM with PBKDF2 key derivation.
- **API Rate Limiting ([`lib/rate-limit.ts`](file:///home/belikedeep/dev/auto-whatsapp/lib/rate-limit.ts))**: In-memory sliding window rate limiters protect public endpoints and webhook ingestion.
- **Role-Based Access Control (RBAC)**: Enforced across all API routes:
  - `SUPER_ADMIN`: Full cross-tenant administrative control.
  - `CLIENT_ADMIN`: Full administrative control within their client workspace.
  - `AGENT`: Read/write access to assigned conversations and leads.

---

## 12. API Route Catalog & Background Crons

### Webhook & Integration Endpoints
- `POST /api/webhooks/whatsapp` — Meta WhatsApp Cloud API webhook handler.
- `GET /api/webhooks/whatsapp` — Meta webhook verification challenge.
- `GET /api/auth/google-calendar/callback` — OAuth2 redirect handler for Google Calendar.
- `GET /api/health` — Application health check & uptime probe.

### Tenant API Routes (`/api/clients/[slug]/...`)
- `GET/POST /conversations` — List conversations and create new threads.
- `GET/POST /conversations/[id]/messages` — Fetch message history and post human agent replies.
- `POST /conversations/[id]/takeover` — Switch conversation between `OPEN` (AI) and `HUMAN` mode.
- `POST /conversations/[id]/assign` — Assign conversation to a specific human agent.
- `GET/POST /leads` — List and create leads.
- `POST /leads/import` — Ingest CSV file lead batches.
- `GET/POST/DELETE /knowledge-base` — Knowledge base CRUD and vector generation.
- `GET /calendar/connect` — Initiate Google Calendar OAuth flow.
- `GET/POST /calendar/meetings` — Query and manage scheduled calendar consultations.
- `GET /analytics` — Real-time metrics and pipeline statistics.

### Background Cron Tasks (`/api/cron/...`)
- `GET /api/cron/sheet-sync` — Periodic Google Sheet lead ingestion.
- `GET /api/cron/meeting-reminders` — Scans for upcoming meetings in the next 60 minutes and dispatches WhatsApp reminders.
- `GET /api/cron/cleanup` — Maintenance and old task log purge.

---

## 13. CLI Scripts & Operations

All CLI operations are managed using `bun run <script>`:

```bash
# Start Next.js development server
bun run dev

# Start pg-boss background worker listener
bun run workers

# Run database migrations and generate Prisma client
bun run db:migrate
bun run db:generate

# Setup vector extensions and pgvector tables
bun run db:setup-supabase

# Seed database with sample superadmin, client, leads, and KB documents
bun run db:seed

# Run ESLint validation
bun run lint
```
