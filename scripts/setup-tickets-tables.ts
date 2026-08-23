// scripts/setup-tickets-tables.ts
import { Client } from "pg";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("❌ DATABASE_URL is not set in environment variables");
  process.exit(1);
}

async function runSetup() {
  const client = new Client({ connectionString });

  try {
    console.log("🔌 Connecting to Supabase database...");
    await client.connect();
    console.log("✅ Connected.");

    console.log("Creating ENUM types if not exists...");
    await client.query(`
      DO $$ BEGIN
        CREATE TYPE "TicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'WAITING_ON_CLIENT', 'RESOLVED', 'CLOSED');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      DO $$ BEGIN
        CREATE TYPE "TicketPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      DO $$ BEGIN
        CREATE TYPE "TicketCategory" AS ENUM ('TECHNICAL', 'WHATSAPP_API', 'BILLING', 'FEATURE_REQUEST', 'BUG', 'ACCOUNT_ACCESS', 'OTHER');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      DO $$ BEGIN
        CREATE TYPE "TicketSenderType" AS ENUM ('CLIENT', 'ADMIN', 'SYSTEM');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
    console.log("✅ Enums verified.");

    console.log("Creating support_tickets table...");
    await client.query(`
      CREATE TABLE IF NOT EXISTS "support_tickets" (
        "id" TEXT NOT NULL,
        "ticketNumber" SERIAL NOT NULL,
        "clientId" TEXT NOT NULL,
        "createdById" TEXT NOT NULL,
        "assignedToId" TEXT,
        "subject" TEXT NOT NULL,
        "description" TEXT NOT NULL,
        "status" "TicketStatus" NOT NULL DEFAULT 'OPEN',
        "priority" "TicketPriority" NOT NULL DEFAULT 'MEDIUM',
        "category" "TicketCategory" NOT NULL DEFAULT 'TECHNICAL',
        "lastRepliedAt" TIMESTAMP(3),
        "resolvedAt" TIMESTAMP(3),
        "closedAt" TIMESTAMP(3),
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id"),
        CONSTRAINT "support_tickets_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "support_tickets_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "support_tickets_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
      );
    `);
    console.log("✅ support_tickets table verified.");

    console.log("Creating ticket_messages table...");
    await client.query(`
      CREATE TABLE IF NOT EXISTS "ticket_messages" (
        "id" TEXT NOT NULL,
        "ticketId" TEXT NOT NULL,
        "senderId" TEXT NOT NULL,
        "senderType" "TicketSenderType" NOT NULL DEFAULT 'CLIENT',
        "message" TEXT NOT NULL,
        "isInternalNote" BOOLEAN NOT NULL DEFAULT false,
        "attachments" TEXT[] DEFAULT ARRAY[]::TEXT[],
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT "ticket_messages_pkey" PRIMARY KEY ("id"),
        CONSTRAINT "ticket_messages_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "support_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "ticket_messages_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `);
    console.log("✅ ticket_messages table verified.");

    console.log("Creating indices...");
    await client.query(`
      CREATE INDEX IF NOT EXISTS "support_tickets_clientId_status_idx" ON "support_tickets"("clientId", "status");
      CREATE INDEX IF NOT EXISTS "support_tickets_status_priority_idx" ON "support_tickets"("status", "priority");
      CREATE INDEX IF NOT EXISTS "ticket_messages_ticketId_createdAt_idx" ON "ticket_messages"("ticketId", "createdAt");
    `);
    console.log("✅ Indices verified.");

    console.log("🎉 All Support Ticket tables & indices setup completed successfully!");
  } catch (error) {
    console.error("❌ Setup failed:", error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

runSetup();
