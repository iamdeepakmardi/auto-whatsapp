// lib/cache.ts
import { NextResponse } from "next/server";

export interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  tags?: string[];
  createdAt: number;
}

export interface CacheOptions {
  ttl?: number; // Time-to-live in seconds (default: 60s)
  tags?: string[]; // Optional tags for grouped invalidation
}

export interface CachedResponseOptions {
  maxAge?: number; // Browser cache time in seconds (default: 0)
  sMaxAge?: number; // Cloudflare Edge / CDN cache time in seconds (default: maxAge or 60)
  staleWhileRevalidate?: number; // SWR grace period in seconds (default: 120)
  isPublic?: boolean; // Whether the cache is public (CDN) or private (per-user)
  tags?: string[];
}

/**
 * High-performance, edge-compatible In-Memory LRU & TTL Cache.
 * Designed for Cloudflare Workers isolates, serverless edge, and Node.js runtimes.
 */
class EdgeMemoryCache {
  private store: Map<string, CacheEntry<unknown>> = new Map();
  private inFlightPromises: Map<string, Promise<unknown>> = new Map();
  private maxItems: number;

  constructor(maxItems = 2500) {
    this.maxItems = maxItems;
  }

  /**
   * Retrieves an item from the cache if it has not expired.
   */
  get<T>(key: string): T | null {
    const entry = this.store.get(key) as CacheEntry<T> | undefined;
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    // Refresh LRU order (delete & re-insert)
    this.store.delete(key);
    this.store.set(key, entry as CacheEntry<unknown>);

    return entry.value;
  }

  /**
   * Stores an item in cache with a TTL (seconds).
   */
  set<T>(key: string, value: T, options?: CacheOptions): void {
    const ttlSeconds = options?.ttl ?? 60;
    const expiresAt = Date.now() + ttlSeconds * 1000;

    // Maintain maxItems bounds by evicting oldest item (LRU)
    if (this.store.size >= this.maxItems) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      expiresAt,
      tags: options?.tags,
      createdAt: Date.now(),
    });
  }

  /**
   * Executes fetcher and caches the result with Stampede Protection (promise coalescing).
   * Multiple concurrent calls for the same key await the single running promise.
   */
  async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    options?: CacheOptions,
  ): Promise<T> {
    // 1. Check existing cache
    const cached = this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    // 2. Check if a fetch is already in flight for this key
    const inFlight = this.inFlightPromises.get(key) as Promise<T> | undefined;
    if (inFlight) {
      return inFlight;
    }

    // 3. Initiate single-flight execution
    const promise = (async () => {
      try {
        const result = await fetcher();
        this.set(key, result, options);
        return result;
      } finally {
        this.inFlightPromises.delete(key);
      }
    })();

    this.inFlightPromises.set(key, promise);
    return promise;
  }

  /**
   * Explicitly deletes a specific key.
   */
  delete(key: string): boolean {
    this.inFlightPromises.delete(key);
    return this.store.delete(key);
  }

  /**
   * Invalidates all keys matching a prefix or wildcard pattern (e.g. "client:acme-realty:*")
   */
  invalidatePattern(pattern: string): number {
    let count = 0;
    const isPrefix = pattern.endsWith("*");
    const cleanPattern = isPrefix ? pattern.slice(0, -1) : pattern;

    for (const key of Array.from(this.store.keys())) {
      if (isPrefix ? key.startsWith(cleanPattern) : key === pattern) {
        this.store.delete(key);
        this.inFlightPromises.delete(key);
        count++;
      }
    }
    return count;
  }

  /**
   * Invalidates all entries associated with a specific tag.
   */
  invalidateTag(tag: string): number {
    let count = 0;
    for (const [key, entry] of Array.from(this.store.entries())) {
      if (entry.tags && entry.tags.includes(tag)) {
        this.store.delete(key);
        this.inFlightPromises.delete(key);
        count++;
      }
    }
    return count;
  }

  /**
   * Clears the entire in-memory cache.
   */
  clear(): void {
    this.store.clear();
    this.inFlightPromises.clear();
  }

  /**
   * Returns cache stats.
   */
  getStats() {
    return {
      size: this.store.size,
      maxItems: this.maxItems,
      inFlight: this.inFlightPromises.size,
    };
  }
}

// Global cache instance across the isolate/process
export const edgeCache = new EdgeMemoryCache(2500);

/**
 * Helper to build an HTTP Cache-Control header string optimized for Cloudflare Edge & Browsers.
 */
export function buildCacheControlHeader(options: CachedResponseOptions = {}): string {
  const {
    maxAge = 0,
    sMaxAge,
    staleWhileRevalidate = 60,
    isPublic = false,
  } = options;

  const directives: string[] = [];

  if (isPublic) {
    directives.push("public");
  } else {
    directives.push("private");
  }

  if (maxAge > 0) {
    directives.push(`max-age=${maxAge}`);
  } else if (!isPublic) {
    directives.push("no-cache");
  }

  if (sMaxAge !== undefined && sMaxAge > 0) {
    directives.push(`s-maxage=${sMaxAge}`);
  }

  if (staleWhileRevalidate > 0) {
    directives.push(`stale-while-revalidate=${staleWhileRevalidate}`);
  }

  return directives.join(", ");
}

/**
 * Creates a JSON NextResponse with proper Edge and Cloudflare caching headers.
 */
export function cachedJsonResponse<T>(
  data: T,
  options: CachedResponseOptions = {},
  status = 200,
): NextResponse {
  const cacheControl = buildCacheControlHeader(options);

  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": cacheControl,
  });

  if (options.tags && options.tags.length > 0) {
    headers.set("Cache-Tag", options.tags.join(","));
  }

  return new NextResponse(JSON.stringify(data), {
    status,
    headers,
  });
}
