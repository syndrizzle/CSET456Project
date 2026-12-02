// Client-safe execution helpers. Keep validation (zod) out of this module so
// it never reaches the browser bundle.

export type Execution = {
  status: string
  conclusion: string | null
  started_at: string | null
  completed_at: string | null
}

export type JobState =
  | "success"
  | "failure"
  | "skipped"
  | "cancelled"
  | "running"
  | "queued"
  | "waiting"
  | "neutral"
  | "unknown"

export function getState(
  execution: Pick<Execution, "status" | "conclusion">
): JobState {
  if (execution.status === "in_progress") return "running"
  if (["queued", "requested", "pending"].includes(execution.status))
    return "queued"
  if (execution.status === "waiting") return "waiting"
  if (execution.status !== "completed") return "unknown"

  switch (execution.conclusion) {
    case "success":
      return "success"
    case "failure":
    case "timed_out":
    case "startup_failure":
    case "action_required":
      return "failure"
    case "skipped":
      return "skipped"
    case "cancelled":
      return "cancelled"
    case "neutral":
      return "neutral"
    default:
      return "unknown"
  }
}

export function durationMs(execution: Execution, now: number): number | null {
  if (!execution.started_at || execution.conclusion === "skipped") return null
  const start = Date.parse(execution.started_at)
  const end = execution.completed_at
    ? Date.parse(execution.completed_at)
    : execution.status === "in_progress"
      ? now
      : NaN
  return Number.isFinite(start) && Number.isFinite(end) && end >= start
    ? end - start
    : null
}

export const PIPELINE_COLUMN_GAP = 320
export const PIPELINE_ROW_GAP = 136

export function formatDuration(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value < 0) return "—"
  const seconds = Math.floor(value / 1000)
  return seconds < 60
    ? `${seconds}s`
    : `${Math.floor(seconds / 60)}m ${seconds % 60}s`
}
