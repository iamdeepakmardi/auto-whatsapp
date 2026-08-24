// lib/client-cache.ts
"use client";

interface ClientCacheEntry<T> {
  data: T;
  timestamp: number;
}

const clientMemoryCache = new Map<string, ClientCacheEntry<unknown>>();
const clientInFlight = new Map<string, Promise<unknown>>();

export interface CachedFetchOptions extends RequestInit {
  ttlMs?: number; // Time in ms data is fresh (default: 30,000ms = 30s)
  forceRefresh?: boolean; // Bypass cache and fetch fresh
}

/**
 * Client-side cached fetch with in-flight deduplication and stale-while-revalidate behavior.
 */
export async function cachedFetch<T = unknown>(
  url: string,
  options: CachedFetchOptions = {},
): Promise<T> {
  const { ttlMs = 30_000, forceRefresh = false, ...fetchOptions } = options;

  // Only GET requests should be cached
  const isGet = !fetchOptions.method || fetchOptions.method.toUpperCase() === "GET";

  if (!forceRefresh && isGet) {
    const cached = clientMemoryCache.get(url);
    if (cached && Date.now() - cached.timestamp < ttlMs) {
      return cached.data as T;
    }

    // Deduplicate simultaneous requests
    const inFlight = clientInFlight.get(url) as Promise<T> | undefined;
    if (inFlight) {
      return inFlight;
    }
  }

  const promise = (async () => {
    try {
      const res = await fetch(url, fetchOptions);
      if (!res.ok) {
        throw new Error(`Fetch error ${res.status}: ${res.statusText}`);
      }
      const data = (await res.json()) as T;
      if (isGet) {
        clientMemoryCache.set(url, { data, timestamp: Date.now() });
      }
      return data;
    } finally {
      clientInFlight.delete(url);
    }
  })();

  if (isGet) {
    clientInFlight.set(url, promise);
  }

  return promise;
}

/**
 * Invalidate client cache entries matching a prefix or exact URL.
 */
export function invalidateClientCache(urlPrefixOrExact: string): void {
  for (const key of Array.from(clientMemoryCache.keys())) {
    if (key.startsWith(urlPrefixOrExact)) {
      clientMemoryCache.delete(key);
    }
  }
}

/**
 * Optimistically update a client cache entry.
 */
export function updateClientCache<T = unknown>(
  url: string,
  updater: (prev: T | undefined) => T,
): void {
  const existing = clientMemoryCache.get(url);
  const updatedData = updater(existing?.data as T | undefined);
  clientMemoryCache.set(url, {
    data: updatedData,
    timestamp: Date.now(),
  });
}

/**
 * Clear all memory cache.
 */
export function clearClientCache(): void {
  clientMemoryCache.clear();
  clientInFlight.clear();
}
