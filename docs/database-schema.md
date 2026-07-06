# Database Schema (Updated for Free Stack)

## Technology

- **Supabase** (PostgreSQL 15 + pgvector built-in)
- **Prisma ORM** for type-safe queries and migrations
- **pgvector** for knowledge-base embedding search (already enabled in Supabase)
- **pg-boss** uses its own tables (auto-created) in the same database

## Updated Prisma Schema

```prisma
// packages/db/schema.prisma

generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["postgresqlExtensions"]
}

datasource db {
  provider   = "postgresql"
  url        = env("DATABASE_URL")
  extensions = [pgvector(map: "vector")]
}

// ─────────────────────────────────────────────
// ENUMS
// ─────────────────────────────────────────────

enum UserRole {
  SUPER_ADMIN
  CLIENT_ADMIN
  AGENT
}

enum LeadStatus {
  NEW
  CONTACTED
  QUALIFIED
  LOST
  CONVERTED
}

enum ConversationStatus {
  OPEN      // AI is handling
  HUMAN     // Human agent took over
  CLOSED    // Resolved
}

enum MessageDirection {
  IN   // From lead
  OUT  // From system / agent
}

enum MessageSender {
  AI
  AGENT
  SYSTEM
}

// ─────────────────────────────────────────────
// CLIENT (Tenant) — includes admin quota fields
// ─────────────────────────────────────────────

model Client {
  id           String    @id @default(cuid())
  name         String
  slug         String    @unique  // URL slug: /dashboard/acme-realty
  logoUrl      String?
  primaryColor String?   @default("#2563EB")
  agentName    String    @default("Alex")  // AI persona name
  timezone     String    @default("Asia/Kolkata")

  // ── Admin-controlled quota fields ─────────────
  isActive       Boolean   @default(true)    // Master on/off switch
  expiresAt      DateTime?                   // Auto-disable after this date
  plan           String    @default("starter") // Label: starter/growth/pro/custom
  billingNote    String?                     // Your private note: "Paying ₹2000/mo UPI"

  // Feature flags (you toggle these per client)
  aiEnabled          Boolean @default(true)
  whatsappEnabled    Boolean @default(true)
  sheetsEnabled      Boolean @default(true)
  csvImportEnabled   Boolean @default(true)
  calendarEnabled    Boolean @default(false)  // Google Calendar AI scheduling

  // Usage limits (null = unlimited)
  maxLeads      Int?     // e.g. 500
  maxAgents     Int?     // e.g. 3
  maxKBDocs     Int?     // e.g. 20
  maxStorageMB  Int?     // e.g. 100 (for file uploads in KB)

  // AI config (per-client model selection)
  aiModel       String   @default("llama-3.3-70b-versatile")
  aiSystemPrompt String? // Override the default prompt template

  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  // Relations
  users              User[]
  leads              Lead[]
  conversations      Conversation[]
  knowledgeBaseDocs  KnowledgeBaseDoc[]
  whatsAppConfig     WhatsAppConfig?
  googleSheetSyncs   GoogleSheetSync[]
  calendarConfig     CalendarConfig?
  scheduledMeetings  ScheduledMeeting[]

  @@map("clients")
}

// ─────────────────────────────────────────────
// USER
// ─────────────────────────────────────────────

model User {
  id           String   @id @default(cuid())
  clientId     String?  // null for SUPER_ADMIN
  email        String   @unique
  passwordHash String
  name         String
  role         UserRole @default(AGENT)
  avatarUrl    String?
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  // Relations
  client           Client?          @relation(fields: [clientId], references: [id], onDelete: Cascade)
  agentAssignments AgentAssignment[]

  @@map("users")
}

// ─────────────────────────────────────────────
// LEAD
// ─────────────────────────────────────────────

model Lead {
  id         String     @id @default(cuid())
  clientId   String
  name       String
  phone      String     // normalized E.164 e.g. +919876543210
  email      String?
  source     String?    // "Google Sheets", "CSV", "Manual", "WhatsApp"
  status     LeadStatus @default(NEW)
  metadata   Json?      // extra fields from sheet/CSV
  notes      String?
  sheetRowId String?    // for Google Sheets dedup
  createdAt  DateTime   @default(now())
  updatedAt  DateTime   @updatedAt

  // Relations
  client       Client       @relation(fields: [clientId], references: [id], onDelete: Cascade)
  conversation Conversation?

  @@unique([clientId, phone])   // dedup by phone per client
  @@map("leads")
}

// ─────────────────────────────────────────────
// CONVERSATION
// ─────────────────────────────────────────────

model Conversation {
  id            String             @id @default(cuid())
  leadId        String             @unique
  clientId      String
  status        ConversationStatus @default(OPEN)
  lastMessageAt DateTime?
  createdAt     DateTime           @default(now())
  updatedAt     DateTime           @updatedAt

  // Relations
  lead            Lead             @relation(fields: [leadId], references: [id], onDelete: Cascade)
  client          Client           @relation(fields: [clientId], references: [id], onDelete: Cascade)
  messages        Message[]
  agentAssignment AgentAssignment?

  @@map("conversations")
}

// ─────────────────────────────────────────────
// MESSAGE
// ─────────────────────────────────────────────

model Message {
  id             String           @id @default(cuid())
  conversationId String
  direction      MessageDirection
  sender         MessageSender    @default(AI)
  body           String
  waMessageId    String?          @unique  // Meta's message ID
  isRead         Boolean          @default(false)
  timestamp      DateTime         @default(now())
  mediaUrl       String?
  mediaType      String?          // "image" | "video" | "document"

  // Relations
  conversation Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)

  @@map("messages")
}

// ─────────────────────────────────────────────
// KNOWLEDGE BASE
// ─────────────────────────────────────────────

model KnowledgeBaseDoc {
  id        String                        @id @default(cuid())
  clientId  String
  title     String
  content   String                        // Full text
  // 384-dim vector from HuggingFace all-MiniLM-L6-v2
  embedding Unsupported("vector(384)")?
  fileUrl   String?                       // Supabase Storage URL if uploaded
  fileSizeKB Int?                         // Track storage usage
  imageUrl  String?                       // Image URL (optional)
  videoUrl  String?                       // Video URL (optional)
  createdAt DateTime                      @default(now())
  updatedAt DateTime                      @updatedAt

  // Relations
  client Client @relation(fields: [clientId], references: [id], onDelete: Cascade)

  @@map("knowledge_base_docs")
}

// ─────────────────────────────────────────────
// WHATSAPP CONFIG
// ─────────────────────────────────────────────

model WhatsAppConfig {
  id            String   @id @default(cuid())
  clientId      String   @unique
  phoneNumberId String   // Meta phone number ID
  wabaId        String   // WhatsApp Business Account ID
  accessToken   String   // Meta access token (store encrypted)
  webhookSecret String   // For HMAC verification
  displayPhone  String   // Human-readable: +91 98765 43210
  greetingTemplate String @default("Hi {name}! Thanks for your interest in {clientName}. How can I help you today?")
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  // Relations
  client Client @relation(fields: [clientId], references: [id], onDelete: Cascade)

  @@map("whatsapp_configs")
}

// ─────────────────────────────────────────────
// AGENT ASSIGNMENT
// ─────────────────────────────────────────────

model AgentAssignment {
  id             String   @id @default(cuid())
  conversationId String   @unique
  agentId        String
  assignedAt     DateTime @default(now())
  note           String?

  // Relations
  conversation Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  agent        User         @relation(fields: [agentId], references: [id])

  @@map("agent_assignments")
}

// ─────────────────────────────────────────────
// GOOGLE SHEET SYNC CONFIG
// ─────────────────────────────────────────────

model GoogleSheetSync {
  id            String    @id @default(cuid())
  clientId      String
  sheetId       String    // Google Sheet ID from URL
  sheetName     String    @default("Sheet1")
  columnMapping Json      // { "name": 0, "phone": 1, "email": 2, "source": 3 }
  lastSyncedAt  DateTime?
  lastSyncCount Int?
  isActive      Boolean   @default(true)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  // Relations
  client Client @relation(fields: [clientId], references: [id], onDelete: Cascade)

  @@map("google_sheet_syncs")
}

// ─────────────────────────────────────────────
// GOOGLE CALENDAR CONFIG
// ─────────────────────────────────────────────

model CalendarConfig {
  id                  String   @id @default(cuid())
  clientId            String   @unique
  googleAccessToken   String   // Stored encrypted via lib/crypto.ts
  googleRefreshToken  String   // Stored encrypted via lib/crypto.ts
  tokenExpiresAt      DateTime // When access token expires
  calendarId          String   @default("primary")
  meetingDuration     Int      @default(30)  // Minutes per meeting slot
  meetingTitle        String   @default("Property Consultation")
  timezone            String   @default("Asia/Kolkata")
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt

  client Client @relation(fields: [clientId], references: [id], onDelete: Cascade)

  @@map("calendar_configs")
}

// ─────────────────────────────────────────────
// SCHEDULED MEETING
// ─────────────────────────────────────────────

model ScheduledMeeting {
  id             String   @id @default(cuid())
  clientId       String
  leadId         String
  conversationId String
  googleEventId  String   // Google Calendar event ID
  startTime      DateTime
  endTime        DateTime
  meetingLink    String?  // Google Meet link if generated
  status         String   @default("CONFIRMED") // CONFIRMED | CANCELLED
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  client Client @relation(fields: [clientId], references: [id], onDelete: Cascade)
  lead   Lead   @relation(fields: [leadId], references: [id], onDelete: Cascade)

  @@map("scheduled_meetings")
}
```

## Key Schema Changes from v1

| Change                                                                 | Reason                                 |
| ---------------------------------------------------------------------- | -------------------------------------- |
| Added `isActive`, `expiresAt`, `plan`, `billingNote` to `Client`       | Admin control without payments         |
| Added `maxLeads`, `maxAgents`, `maxKBDocs`, `maxStorageMB` to `Client` | Quota enforcement                      |
| Added `aiEnabled`, `whatsappEnabled`, `sheetsEnabled` flags            | Feature toggling per client            |
| Added `calendarEnabled` flag to `Client`                               | Google Calendar feature gate           |
| Added `aiModel`, `aiSystemPrompt` to `Client`                          | Per-client AI customization            |
| Changed embedding to `vector(384)` from `vector(1536)`                 | HuggingFace MiniLM vs OpenAI           |
| Added `greetingTemplate` to `WhatsAppConfig`                           | Per-client first-message customization |
| Added `fileSizeKB` to `KnowledgeBaseDoc`                               | Track storage usage against quota      |
| Added `CalendarConfig` model                                           | Store OAuth tokens per client          |
| Added `ScheduledMeeting` model                                         | Track AI-scheduled meetings            |

## Supabase Setup (one-time)

```sql
-- pgvector is already enabled in Supabase
-- Run after migrations:

-- Cosine similarity index for KB search (tune lists to doc count)
CREATE INDEX ON knowledge_base_docs
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 50);

-- Enable Realtime for these tables
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE leads;
```

## Admin Quota Fields — Full Explanation

```
isActive: false         → Login blocked, API returns 403 for all client routes
expiresAt: past date    → Same as isActive=false, but auto-expires
plan: "starter"         → Your label only, no automated behavior
billingNote: "..."      → Visible only in super-admin panel
maxLeads: 500           → 501st lead import returns 429 Too Many Requests
maxAgents: 3            → 4th agent invite returns 429
maxKBDocs: 20           → 21st doc create returns 429
maxStorageMB: 100       → File upload returns 413 if total exceeds limit
aiEnabled: false        → AI replies disabled; incoming msgs notify agent only
whatsappEnabled: false  → All WhatsApp sends blocked
sheetsEnabled: false    → Sheet sync UI hidden + API returns 403
```

## ER Diagram

```
Client ──┬── User (many)
         ├── Lead (many) ── Conversation (1) ── Message (many)
         │                                   └── AgentAssignment (1) ── User
         │             └── ScheduledMeeting (many)
         ├── KnowledgeBaseDoc (many)
         ├── WhatsAppConfig (1)
         ├── CalendarConfig (1)
         └── GoogleSheetSync (many)
```

## Column Mapping Format (Sheets + CSV)

Both Google Sheets and CSV import use the same mapping format:

```json
{
  "name": 0,
  "phone": 1,
  "email": 2,
  "source": 3,
  "notes": 4
}
```

Zero-indexed column numbers. Null means that field is not in the source.
