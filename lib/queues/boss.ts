// lib/queues/boss.ts
import { PgBoss } from "pg-boss";

const globalForBoss = global as unknown as { boss: PgBoss };

export const boss =
  globalForBoss.boss ||
  new PgBoss({
    connectionString: process.env.DATABASE_URL!,
    schema: "pgboss", // Keeps queue tables isolated in their own schema
  });

if (process.env.NODE_ENV !== "production") globalForBoss.boss = boss;

let isStarted = false;

export async function startQueue() {
  if (isStarted) return boss;
  try {
    console.log("🚀 Starting pg-boss task queue...");
    await boss.start();
    isStarted = true;
    console.log("✅ Task queue started.");

    // Explicitly initialize/declare queues
    console.log("📦 Creating pg-boss queues...");
    await boss.createQueue("outbound-message");
    await boss.createQueue("ai-reply");
    console.log("✅ Queues created successfully.");

    return boss;
  } catch (err) {
    console.error("❌ Failed to start pg-boss task queue:", err);
    throw err;
  }
}
