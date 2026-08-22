// lib/queues/boss.ts
/**
 * Legacy shim for pg-boss.
 * Queue operations have been migrated to serverless QStash endpoints (@/lib/queues/qstash).
 */
export async function startQueue() {
  console.log("⚡ Queue system active via serverless endpoints.");
  return null;
}
