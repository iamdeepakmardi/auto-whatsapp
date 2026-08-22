// lib/db.ts
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

/**
 * Detect Cloudflare Workers runtime.
 *
 * CF Workers expose navigator.userAgent === 'Cloudflare-Workers'.
 * This is the same check used internally by the `pg` package to switch
 * to CloudflareSocket — we use it to decide pool strategy.
 */
function isCloudflareRuntime(): boolean {
  if (
    typeof navigator === "object" &&
    navigator !== null &&
    typeof navigator.userAgent === "string"
  ) {
    return navigator.userAgent === "Cloudflare-Workers";
  }
  return false;
}

/**
 * Create a Prisma client backed by a pg Pool.
 *
 * CF Workers: fresh pool per invocation with max=1 and zero idle timeout.
 * This prevents the pool from holding open TCP connections across the
 * Worker isolation boundary, which causes the runtime to kill the Worker
 * as "hung" (CPU timeout) before a response is generated.
 *
 * Node.js (local dev): pool is reused via module-level singleton (fast).
 *
 * The `pg` package auto-detects the CF runtime and uses CloudflareSocket
 * (from `pg-cloudflare`) instead of Node.js net/tls — no manual patching needed.
 */
function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  const pool = new Pool({
    connectionString,
    // In CF Workers: single connection, close immediately when idle.
    // In Node.js: allow up to 5 connections reused across requests.
    max: isCloudflareRuntime() ? 1 : 5,
    // Zero idle timeout in CF Workers so the connection is released as
    // soon as the query completes and doesn't keep the Worker event loop alive.
    idleTimeoutMillis: isCloudflareRuntime() ? 0 : 10_000,
    // Allow the pool to exit cleanly when all clients are idle.
    allowExitOnIdle: true,
  });

  const adapter = new PrismaPg(pool);
  return new PrismaClient({
    adapter,
    log: ["error", "warn"],
  });
}

// Singleton only in Node.js — Workers must not cache across invocations.
let _nodeInstance: PrismaClient | null = null;

export function getPrisma(): PrismaClient {
  if (isCloudflareRuntime()) {
    // CF Workers: always fresh — no shared state between isolated invocations
    return createPrismaClient();
  }
  // Node.js dev: reuse singleton for connection efficiency
  if (!_nodeInstance) {
    _nodeInstance = createPrismaClient();
  }
  return _nodeInstance;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrisma();
    const value = (client as unknown as Record<string, unknown>)[prop as string];
    if (typeof value === "function") {
      return value.bind(client);
    }
    return value;
  },
});

