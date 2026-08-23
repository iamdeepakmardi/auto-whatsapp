// lib/ai/gateway.ts

/**
 * Cloudflare AI Gateway integration helper.
 *
 * Provides automatic caching, rate limiting, request logging, and fallbacks
 * by routing LLM and audio transcription requests through Cloudflare AI Gateway.
 *
 * Configuration:
 * - CLOUDFLARE_AI_GATEWAY_URL: e.g. "https://gateway.ai.cloudflare.com/v1/{account_id}/{gateway_name}"
 *   or
 * - CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_AI_GATEWAY_NAME
 *
 * If not configured, gracefully falls back to direct provider URLs.
 */

export interface AIGatewayOptions {
  cacheTtlSeconds?: number; // Caching duration for repeated queries (e.g. 3600 for 1h)
  skipCache?: boolean; // Skip cache for dynamic conversations
  metadata?: Record<string, string>; // Tags for Cloudflare analytics (e.g. tenant slug, model)
}

/**
 * Returns the base AI Gateway URL if configured, or null.
 */
export function getAIGatewayBaseUrl(): string | null {
  if (process.env.CLOUDFLARE_AI_GATEWAY_URL) {
    return process.env.CLOUDFLARE_AI_GATEWAY_URL.replace(/\/+$/, "");
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const gatewayName =
    process.env.CLOUDFLARE_AI_GATEWAY_NAME ||
    process.env.CLOUDFLARE_AI_GATEWAY_ID;

  if (accountId && gatewayName) {
    return `https://gateway.ai.cloudflare.com/v1/${accountId}/${gatewayName}`;
  }

  return null;
}

/**
 * Builds the appropriate API endpoint URL (either via Cloudflare AI Gateway or direct provider).
 *
 * @param provider "groq" | "openai" | "anthropic"
 * @param path Endpoint path, e.g. "/chat/completions" or "/audio/transcriptions"
 */
export function getAIGatewayEndpoint(
  provider: "groq" | "openai" | "anthropic",
  path: string,
): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const gatewayBase = getAIGatewayBaseUrl();

  if (gatewayBase) {
    // Cloudflare AI Gateway universal endpoint format:
    // https://gateway.ai.cloudflare.com/v1/{account_id}/{gateway_id}/{provider}/openai/v1/... (for Groq/OpenAI compat)
    if (provider === "groq") {
      return `${gatewayBase}/groq/openai/v1${cleanPath}`;
    }
    if (provider === "openai") {
      return `${gatewayBase}/openai/v1${cleanPath}`;
    }
    if (provider === "anthropic") {
      return `${gatewayBase}/anthropic/v1${cleanPath}`;
    }
  }

  // Fallbacks to direct provider endpoints
  switch (provider) {
    case "groq":
      return `https://api.groq.com/openai/v1${cleanPath}`;
    case "openai":
      return `https://api.openai.com/v1${cleanPath}`;
    case "anthropic":
      return `https://api.anthropic.com/v1${cleanPath}`;
    default:
      throw new Error(`Unsupported AI provider: ${provider}`);
  }
}

/**
 * Returns Cloudflare AI Gateway custom request headers (caching & metadata).
 */
export function getAIGatewayHeaders(
  options: AIGatewayOptions = {},
): Record<string, string> {
  const headers: Record<string, string> = {};

  if (!getAIGatewayBaseUrl()) {
    return headers;
  }

  if (options.skipCache) {
    headers["cf-aig-skip-cache"] = "true";
  } else if (options.cacheTtlSeconds && options.cacheTtlSeconds > 0) {
    headers["cf-aig-cache-ttl"] = String(options.cacheTtlSeconds);
  }

  if (options.metadata && Object.keys(options.metadata).length > 0) {
    headers["cf-aig-metadata"] = JSON.stringify(options.metadata);
  }

  return headers;
}
