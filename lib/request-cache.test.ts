import { describe, expect, it, vi } from "vitest"

import { requestCache } from "./request-cache"

describe("requestCache", () => {
  it("shares in-flight requests and serves fresh values", async () => {
    let now = 0
    const cache = requestCache<number>(() => now)
    const load = vi.fn(async () => 1)
    const ttl = () => 1000
    const [a, b] = await Promise.all([
      cache.get("k", load, { ttl }),
      cache.get("k", load, { ttl }),
    ])
    expect([a, b, load.mock.calls.length]).toEqual([1, 1, 1])
    now = 999
    await cache.get("k", load, { ttl })
    expect(load).toHaveBeenCalledTimes(1)
    now = 1000
    await cache.get("k", load, { ttl })
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("refreshes on demand and keeps lifetime value-dependent", async () => {
    const cache = requestCache<{ done: boolean }>(() => 0)
    const ttl = (value: { done: boolean }) => (value.done ? Infinity : 0)
    await cache.get("active", async () => ({ done: false }), { ttl })
    const load = vi.fn(async () => ({ done: true }))
    await cache.get("active", load, { ttl })
    await cache.get("active", load, { ttl })
    expect(load).toHaveBeenCalledTimes(1)
    await cache.get("active", load, { ttl, fresh: true })
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("forgets failures but keeps the last good value to show", async () => {
    const cache = requestCache<number>(() => 0)
    const ttl = () => 1000
    await expect(
      cache.get("k", () => Promise.reject(new Error("no")), { ttl })
    ).rejects.toThrow("no")
    expect(cache.peek("k")).toBeUndefined()
    await cache.get("k", async () => 2, { ttl })
    await expect(
      cache.get("k", () => Promise.reject(new Error("no")), {
        ttl,
        fresh: true,
      })
    ).rejects.toThrow("no")
    expect(cache.peek("k")).toBe(2)
    await expect(cache.get("k", async () => 3, { ttl })).resolves.toBe(3)
  })

  it("adopts an in-flight request without loading again", async () => {
    const cache = requestCache<number>(() => 0)
    const load = vi.fn(async () => 2)
    cache.seed("k", Promise.resolve(1), () => 1000)
    cache.seed("k", Promise.resolve(3), () => 1000)
    await expect(cache.get("k", load, { ttl: () => 1000 })).resolves.toBe(1)
    expect(load).not.toHaveBeenCalled()
  })
})
