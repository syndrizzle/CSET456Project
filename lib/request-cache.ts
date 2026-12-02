/**
 * Promise cache for client reads: concurrent callers share one request,
 * results stay fresh for a value-dependent time, and failures are not kept.
 */
export function requestCache<T>(now: () => number = Date.now) {
  const entries = new Map<
    string,
    { promise: Promise<T>; value?: T; expires: number }
  >()

  return {
    /** The last resolved value, even if it is due for a refresh. */
    peek(key: string): T | undefined {
      return entries.get(key)?.value
    },

    /** Adopt a request that is already in flight, such as server-streamed data. */
    seed(key: string, promise: Promise<T>, ttl: (value: T) => number) {
      if (entries.has(key)) return
      this.get(key, () => promise, { ttl })
    },

    get(
      key: string,
      load: () => Promise<T>,
      { ttl, fresh = false }: { ttl: (value: T) => number; fresh?: boolean }
    ): Promise<T> {
      const entry = entries.get(key)
      if (entry && !fresh && entry.expires > now()) return entry.promise
      const promise = load().then(
        (value) => {
          if (entries.get(key)?.promise === promise)
            entries.set(key, { promise, value, expires: now() + ttl(value) })
          return value
        },
        (error: unknown) => {
          if (entries.get(key)?.promise === promise) {
            if (entry?.value === undefined) entries.delete(key)
            else entries.set(key, { ...entry, expires: 0 })
          }
          throw error
        }
      )
      // Pending requests are shared until they settle.
      entries.set(key, { promise, value: entry?.value, expires: Infinity })
      return promise
    },
  }
}
