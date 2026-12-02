import type { Execution } from "./state"

export type TimelineBar = {
  id: string
  /** Offset and width as percentages of the run window, or null without timing. */
  start: number | null
  width: number | null
  durationMs: number | null
}

export type Timeline = {
  windowMs: number
  bars: TimelineBar[]
}

function time(value: string | null) {
  const parsed = value ? Date.parse(value) : NaN
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * Place jobs on a shared time axis: when each started and how long it ran,
 * relative to the earliest start. Running jobs end at `now`. Jobs without a
 * valid start (queued, skipped, malformed) get no bar rather than a guess.
 */
export function toTimeline(
  jobs: Array<{ id: string; execution: Execution }>,
  now: number
): Timeline {
  const spans = jobs.map(({ id, execution }) => {
    const start = time(execution.started_at)
    const end =
      execution.conclusion === "skipped"
        ? null
        : (time(execution.completed_at) ??
          (execution.status === "in_progress" ? now : null))
    const valid = start !== null && end !== null && end >= start
    return { id, start: valid ? start : null, end: valid ? end : null }
  })
  const timed = spans.filter((span) => span.start !== null)
  if (!timed.length)
    return {
      windowMs: 0,
      bars: spans.map(({ id }) => ({
        id,
        start: null,
        width: null,
        durationMs: null,
      })),
    }
  const origin = Math.min(...timed.map((span) => span.start!))
  const windowMs = Math.max(...timed.map((span) => span.end!)) - origin
  return {
    windowMs,
    bars: spans.map(({ id, start, end }) => {
      if (start === null || end === null)
        return { id, start: null, width: null, durationMs: null }
      // A zero-length window still shows every timed job as a full bar.
      const scale = windowMs > 0 ? 100 / windowMs : 0
      return {
        id,
        start: windowMs > 0 ? (start - origin) * scale : 0,
        width: windowMs > 0 ? (end - start) * scale : 100,
        durationMs: end - start,
      }
    }),
  }
}
