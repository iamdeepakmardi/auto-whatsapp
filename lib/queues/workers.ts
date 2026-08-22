// lib/queues/workers.ts
/**
 * Serverless queue adapter delegating to Upstash QStash.
 * Background jobs are executed via HTTP endpoints (/api/jobs/*).
 */
export {
  queueOutboundMessage,
  queueAIReply,
  type OutboundMessagePayload,
  type AIReplyPayload,
} from "./qstash";

export async function registerWorkers() {
  // No-op in serverless environment: routes under /api/jobs/* handle incoming jobs automatically
  console.log("⚡ Serverless worker endpoints active at /api/jobs/*");
}
