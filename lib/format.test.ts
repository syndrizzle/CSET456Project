import { describe, expect, it } from "vitest"

import { formatRelativeTime, formatTimestamp, runDurationMs } from "./format"

const now = Date.parse("2026-11-30T12:00:00Z")

describe("formatRelativeTime", () => {
  it.each([
    ["2026-11-30T11:59:30Z", "just now"],
    ["2026-11-30T11:58:00Z", "2m ago"],
    ["2026-11-30T09:00:00Z", "3h ago"],
    ["2026-11-29T12:00:00Z", "yesterday"],
    ["2026-11-16T12:00:00Z", "2w ago"],
    ["2025-11-30T12:00:00Z", "last yr."],
  ])("formats %s as %s", (value, expected) =>
    expect(formatRelativeTime(value, now)).toBe(expected)
  )

  it("does not guess future, invalid or clockless times", () => {
    expect(formatRelativeTime("2026-11-30T12:05:00Z", now)).toBeNull()
    expect(formatRelativeTime("not a date", now)).toBeNull()
    expect(formatRelativeTime("2026-11-30T11:00:00Z", NaN)).toBeNull()
  })
})

describe("formatTimestamp", () => {
  it("formats valid timestamps and rejects malformed input", () => {
    expect(formatTimestamp("2026-11-30T12:00:00Z")).toMatch(/Nov 30, 2026/)
    expect(formatTimestamp("")).toBeNull()
  })
})

describe("runDurationMs", () => {
  const started = "2026-11-30T11:58:00Z"

  it("uses the last update for completed runs", () => {
    expect(
      runDurationMs(
        {
          status: "completed",
          run_started_at: started,
          updated_at: "2026-11-30T11:59:30Z",
        },
        now
      )
    ).toBe(90_000)
  })

  it("uses the explicit clock for active runs", () => {
    expect(
      runDurationMs({ status: "in_progress", run_started_at: started }, now)
    ).toBe(120_000)
  })

  it("leaves queued, missing, malformed and negative timing unknown", () => {
    expect(
      runDurationMs({ status: "queued", run_started_at: started }, now)
    ).toBeNull()
    expect(
      runDurationMs({ status: "completed", updated_at: started }, now)
    ).toBeNull()
    expect(
      runDurationMs(
        { status: "completed", run_started_at: "bad", updated_at: started },
        now
      )
    ).toBeNull()
    expect(
      runDurationMs(
        {
          status: "completed",
          run_started_at: started,
          updated_at: "2026-11-30T11:00:00Z",
        },
        now
      )
    ).toBeNull()
  })
})
