# Database Schema

## Technology
- **PostgreSQL 16** with **pgvector** extension (for KB embeddings)
- **Prisma ORM** for type-safe queries and migrations

## Full Prisma Schema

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
// CLIENT (Tenant)
// ─────────────────────────────────────────────

model Client {
  id          String   @id @default(cuid())
  name        String
  slug        String   @unique  // used in URLs: /dashboard/acme-realty
  logoUrl     String?
  primaryColor String? @default("#2563EB")
  agentName   String   @default("Alex")  // AI persona name
  timezone    String   @default("Asia/Kolkata")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  // Relations
  users              User[]
  leads              Lead[]
  conversations      Conversation[]
  knowledgeBaseDocs  KnowledgeBaseDoc[]
  whatsAppConfig     WhatsAppConfig?
  googleSheetSync    GoogleSheetSync[]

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
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  // Relations
  client          Client?          @relation(fields: [clientId], references: [id], onDelete: Cascade)
  agentAssignments AgentAssignment[]

  @@map("users")
}

// ─────────────────────────────────────────────
// LEAD
// ─────────────────────────────────────────────

model Lead {
  id           String     @id @default(cuid())
  clientId     String
  name         String
  phone        String                // normalized E.164 format e.g. +919876543210
  email        String?
  source       String?               // "Google Sheets", "Manual", etc.
  status       LeadStatus @default(NEW)
  metadata     Json?                 // arbitrary extra fields from sheet
  notes        String?
  sheetRowId   String?               // original sheet row identifier for dedup
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt

  // Relations
  client       Client       @relation(fields: [clientId], references: [id], onDelete: Cascade)
  conversation Conversation?

  @@unique([clientId, phone])        // dedup by phone per client
  @@map("leads")
}

// ─────────────────────────────────────────────
// CONVERSATION
// ─────────────────────────────────────────────

model Conversation {
  id          String             @id @default(cuid())
  leadId      String             @unique
  clientId    String
  status      ConversationStatus @default(OPEN)
  lastMessageAt DateTime?
  createdAt   DateTime           @default(now())
  updatedAt   DateTime           @updatedAt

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

  // Relations
  conversation Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)

  @@map("messages")
}

// ─────────────────────────────────────────────
// KNOWLEDGE BASE
// ─────────────────────────────────────────────

model KnowledgeBaseDoc {
  id        String                       @id @default(cuid())
  clientId  String
  title     String
  content   String                       // Full text
  embedding Unsupported("vector(1536)")? // OpenAI text-embedding-3-small
  fileUrl   String?                      // If uploaded as file
  createdAt DateTime                     @default(now())
  updatedAt DateTime                     @updatedAt

  // Relations
  client Client @relation(fields: [clientId], references: [id], onDelete: Cascade)

  @@map("knowledge_base_docs")
}

// ─────────────────────────────────────────────
// WHATSAPP CONFIG
// ─────────────────────────────────────────────

model WhatsAppConfig {
  id             String   @id @default(cuid())
  clientId       String   @unique
  phoneNumberId  String   // Meta phone number ID
  wabaId         String   // WhatsApp Business Account ID
  accessToken    String   // Meta access token (encrypted at rest)
  webhookSecret  String   // For HMAC verification
  displayPhone   String   // Human-readable phone e.g. +91 98765 43210
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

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
  sheetId       String                 // Google Sheet ID from URL
  sheetName     String    @default("Sheet1")
  columnMapping Json                   // { name: "A", phone: "B", email: "C", ... }
  lastSyncedAt  DateTime?
  lastSyncCount Int?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  // Relations
  client Client @relation(fields: [clientId], references: [id], onDelete: Cascade)

  @@map("google_sheet_syncs")
}
```

## Column Mapping Format

```json
{
  "name": 0,
  "phone": 1,
  "email": 2,
  "source": 3,
  "notes": 4
}
```

Zero-indexed column numbers. The sync job uses this map to normalize each row.

## pgvector Setup

```sql
-- Run once after DB creation
CREATE EXTENSION IF NOT EXISTS vector;

-- Similarity search index (IVFFlat, tune lists based on doc count)
CREATE INDEX ON knowledge_base_docs 
USING ivfflat (embedding vector_cosine_ops) 
WITH (lists = 100);
```

## ER Diagram

```
Client ──┬── User (many)
         ├── Lead (many) ── Conversation (1) ── Message (many)
         │                                   └── AgentAssignment (1) ── User
         ├── KnowledgeBaseDoc (many)
         ├── WhatsAppConfig (1)
         └── GoogleSheetSync (many)
```
