import type { WorkflowRun } from "./github/types"

const relative = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
  style: "narrow",
})
const absolute = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
})
const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
]

function timestamp(value: string | null | undefined) {
  const time = value ? Date.parse(value) : NaN
  return Number.isFinite(time) ? time : null
}

/** Relative age with an explicit clock. Future and invalid times are not guessed. */
export function formatRelativeTime(value: string, now: number): string | null {
  const time = timestamp(value)
  if (time === null || !Number.isFinite(now)) return null
  const seconds = Math.round((now - time) / 1000)
  if (seconds < 0) return null
  if (seconds < 45) return "just now"
  for (const [unit, size] of units)
    if (seconds >= size)
      return relative.format(-Math.floor(seconds / size), unit)
  return relative.format(-1, "minute")
}

export function formatTimestamp(value: string): string | null {
  const time = timestamp(value)
  return time === null ? null : absolute.format(time)
}

/** Wall-clock run time. Completed runs use GitHub's last update; active runs use `now`. */
export function runDurationMs(
  run: Pick<WorkflowRun, "status" | "run_started_at" | "updated_at">,
  now: number
): number | null {
  const start = timestamp(run.run_started_at)
  const end =
    run.status === "completed"
      ? timestamp(run.updated_at)
      : run.status === "in_progress"
        ? now
        : null
  return start !== null && end !== null && Number.isFinite(end) && end >= start
    ? end - start
    : null
}
