// scripts/migrate-new-features.ts
import { Client } from "pg";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("❌ DATABASE_URL is not set in environment variables");
  process.exit(1);
}

async function runMigration() {
  const client = new Client({ connectionString });

  try {
    console.log("🔌 Connecting to database...");
    await client.connect();
    console.log("✅ Connected.");

    // 1. Add deliveredAt and readAt to messages table
    console.log("Adding deliveredAt and readAt columns to messages...");
    await client.query(`
      ALTER TABLE "messages" 
      ADD COLUMN IF NOT EXISTS "deliveredAt" TIMESTAMP(3),
      ADD COLUMN IF NOT EXISTS "readAt" TIMESTAMP(3);
    `);
    console.log("✅ Messages columns verified.");

    // 2. Create campaigns table
    console.log("Creating campaigns table if not exists...");
    await client.query(`
      CREATE TABLE IF NOT EXISTS "campaigns" (
        "id" TEXT NOT NULL,
        "clientId" TEXT NOT NULL,
        "name" TEXT NOT NULL,
        "targetStatus" TEXT,
        "message" TEXT NOT NULL,
        "sentCount" INTEGER NOT NULL DEFAULT 0,
        "failedCount" INTEGER NOT NULL DEFAULT 0,
        "status" TEXT NOT NULL DEFAULT 'COMPLETED',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT "campaigns_pkey" PRIMARY KEY ("id"),
        CONSTRAINT "campaigns_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE
      );
    `);
    console.log("✅ Campaigns table verified.");

    // 3. Check and log verification
    const msgCols = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'messages' AND column_name IN ('deliveredAt', 'readAt');
    `);
    console.log("Verified 'messages' columns:", msgCols.rows);

    const campaignTable = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_name = 'campaigns';
    `);
    console.log("Verified 'campaigns' table:", campaignTable.rows);

    console.log("🎉 Database schema migration successfully applied!");
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("❌ Migration failed:", error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

runMigration();
