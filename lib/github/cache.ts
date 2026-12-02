/** A small JSON cache. Values are public GitHub data, never credentials. */
export type JsonCache = {
  get<T>(key: string): Promise<T | undefined>
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>
}

// Bump when a cached payload shape changes so old entries are never read.
const version = "v1"

/**
 * Workers Cache API store. It is per-colo and best-effort: a miss or an
 * unavailable cache (Next development, workers.dev previews) just loads fresh.
 */
export function workersCache(
  origin: string,
  waitUntil?: (promise: Promise<unknown>) => void
): JsonCache | undefined {
  const store =
    typeof caches !== "undefined" && "default" in caches
      ? (caches as unknown as { default: Cache }).default
      : undefined
  if (!store) return
  const request = (key: string) =>
    new Request(`${origin}/__rill-cache/${version}/${encodeURIComponent(key)}`)

  return {
    async get<T>(key: string) {
      try {
        const response = await store.match(request(key))
        return response ? ((await response.json()) as T) : undefined
      } catch {
        return undefined
      }
    },
    async set(key, value, ttlSeconds) {
      if (ttlSeconds <= 0) return
      const write = store
        .put(
          request(key),
          Response.json(value, {
            headers: { "Cache-Control": `public, max-age=${ttlSeconds}` },
          })
        )
        .catch(() => undefined)
      if (waitUntil) waitUntil(write)
      else await write
    },
  }
}

/** In-memory store for tests and single-process development. */
export function memoryCache(now: () => number = Date.now): JsonCache {
  const entries = new Map<string, { value: unknown; expires: number }>()
  return {
    async get<T>(key: string) {
      const entry = entries.get(key)
      if (!entry || entry.expires <= now()) return undefined
      return structuredClone(entry.value) as T
    },
    async set(key, value, ttlSeconds) {
      if (ttlSeconds > 0)
        entries.set(key, {
          value: structuredClone(value),
          expires: now() + ttlSeconds * 1000,
        })
    },
  }
}
