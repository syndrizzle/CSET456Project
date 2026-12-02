import { describe, expect, it } from "vitest"

import { toTimeline } from "./timeline"

const now = Date.parse("2026-12-02T10:10:00Z")
const job = (
  id: string,
  started_at: string | null,
  completed_at: string | null,
  status = "completed",
  conclusion: string | null = "success"
) => ({ id, execution: { status, conclusion, started_at, completed_at } })

describe("toTimeline", () => {
  it("places sequential and parallel jobs on one axis", () => {
    const timeline = toTimeline(
      [
        job("build", "2026-12-02T10:00:00Z", "2026-12-02T10:01:00Z"),
        job("test", "2026-12-02T10:01:00Z", "2026-12-02T10:03:00Z"),
        job("lint", "2026-12-02T10:01:00Z", "2026-12-02T10:01:30Z"),
        job("deploy", "2026-12-02T10:03:00Z", "2026-12-02T10:04:00Z"),
      ],
      now
    )
    expect(timeline.windowMs).toBe(240_000)
    expect(timeline.bars.map(({ start, width }) => [start, width])).toEqual([
      [0, 25],
      [25, 50],
      [25, 12.5],
      [75, 25],
    ])
  })

  it("ends running jobs at the snapshot time", () => {
    const { bars, windowMs } = toTimeline(
      [
        job("build", "2026-12-02T10:00:00Z", "2026-12-02T10:05:00Z"),
        job("test", "2026-12-02T10:05:00Z", null, "in_progress", null),
      ],
      now
    )
    expect(windowMs).toBe(600_000)
    expect(bars[1]).toMatchObject({ start: 50, width: 50, durationMs: 300_000 })
  })

  it("gives queued, skipped and malformed jobs no bar", () => {
    const { bars } = toTimeline(
      [
        job("build", "2026-12-02T10:00:00Z", "2026-12-02T10:01:00Z"),
        job("queued", null, null, "queued", null),
        job(
          "skipped",
          "2026-12-02T10:01:00Z",
          "2026-12-02T10:01:00Z",
          "completed",
          "skipped"
        ),
        job("bad", "not a date", "2026-12-02T10:01:00Z"),
        job("backwards", "2026-12-02T10:01:00Z", "2026-12-02T10:00:00Z"),
        job("stuck", "2026-12-02T10:00:00Z", null, "queued", null),
      ],
      now
    )
    expect(
      bars.slice(1).every((bar) => bar.start === null && bar.width === null)
    ).toBe(true)
    expect(bars[0]).toMatchObject({ start: 0, width: 100 })
  })

  it("handles empty input and an instantaneous run", () => {
    expect(toTimeline([], now)).toEqual({ windowMs: 0, bars: [] })
    const { bars, windowMs } = toTimeline(
      [job("a", "2026-12-02T10:00:00Z", "2026-12-02T10:00:00Z")],
      now
    )
    expect(windowMs).toBe(0)
    expect(bars[0]).toMatchObject({ start: 0, width: 100, durationMs: 0 })
  })
})
