// scripts/run-workers.ts
import { startQueue } from "../lib/queues/boss";
import { registerWorkers } from "../lib/queues/workers";
import * as dotenv from "dotenv";
import * as path from "path";

// Load environment variables
dotenv.config({ path: path.join(process.cwd(), ".env") });

async function main() {
  console.log("🏁 Initializing backend worker process...");
  await startQueue();
  await registerWorkers();
  console.log(
    "👷 Workers are now listening to the queue. Keep this process running.",
  );
}

main().catch((err) => {
  console.error("❌ Failed to start worker process:", err);
  process.exit(1);
});
