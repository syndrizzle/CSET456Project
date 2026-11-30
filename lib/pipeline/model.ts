import { z } from "zod"

// Preserve provider strings: new GitHub statuses must not become false successes.
const executionSchema = z.object({
  status: z.string().min(1).max(64),
  conclusion: z.string().max(64).nullable(),
  started_at: z.string().nullable(),
  completed_at: z.string().nullable(),
})

export const stepSchema = executionSchema.extend({
  number: z.number().int().positive(),
  name: z.string().min(1).max(1000),
})

export const jobSchema = executionSchema.extend({
  id: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  name: z.string().min(1).max(1000),
  logUrl: z.url({ protocol: /^https$/, hostname: /^github\.com$/ }).optional(),
  steps: z.array(stepSchema).max(1000).default([]),
})

export const jobsSchema = z.array(jobSchema).max(500)
export type Job = z.infer<typeof jobSchema>
export type Execution = z.infer<typeof executionSchema>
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

export const dependencySchema = z.object({
  source: z.string().min(1).max(1000),
  // Keys are execution job IDs, not display names or workflow YAML job keys.
  needs: z.record(z.string(), z.array(z.string()).max(500)),
})
export type VerifiedDependencies = z.infer<typeof dependencySchema>

export type PipelineNodeData = {
  job: Job
  state: JobState
  durationMs: number | null
}

export type PipelineGraph = {
  nodes: Array<{
    id: string
    type: "job"
    position: { x: number; y: number }
    data: PipelineNodeData
  }>
  edges: Array<{ id: string; source: string; target: string }>
  dependencySource: string | null
}

export const PIPELINE_COLUMN_GAP = 280
export const PIPELINE_ROW_GAP = 156

/** Validate external input; keep transformation pure and its clock explicit. */
export function toPipelineGraph(
  input: unknown,
  dependencies?: VerifiedDependencies,
  now = Date.now()
): PipelineGraph {
  const jobs = jobsSchema.parse(input).sort((a, b) => a.id - b.id)
  const ids = new Set(jobs.map((job) => String(job.id)))
  if (ids.size !== jobs.length) throw new Error("Duplicate execution job IDs")
  const mapping = dependencies ? dependencySchema.parse(dependencies) : null
  const edges: PipelineGraph["edges"] = []
  const levels = new Map<string, number>()

  if (mapping) {
    const keys = Object.keys(mapping.needs)
    if (keys.length !== ids.size || keys.some((id) => !ids.has(id))) {
      throw new Error(
        "Dependency map must describe every execution job exactly once"
      )
    }
    for (const id of ids) {
      for (const parent of new Set(mapping.needs[id])) {
        if (!ids.has(parent))
          throw new Error(`Unknown dependency job: ${parent}`)
        edges.push({ id: `${parent}->${id}`, source: parent, target: id })
      }
    }

    // Kahn's algorithm: no recursion; preserve parallel branches and reject cycles.
    const indegree = new Map([...ids].map((id) => [id, 0]))
    const children = new Map([...ids].map((id) => [id, [] as string[]]))
    for (const edge of edges) {
      indegree.set(edge.target, indegree.get(edge.target)! + 1)
      children.get(edge.source)!.push(edge.target)
    }
    const queue = [...ids].filter((id) => indegree.get(id) === 0)
    for (const id of queue) levels.set(id, 0)
    for (let index = 0; index < queue.length; index++) {
      const id = queue[index]
      for (const child of children.get(id)!) {
        levels.set(child, Math.max(levels.get(child) ?? 0, levels.get(id)! + 1))
        indegree.set(child, indegree.get(child)! - 1)
        if (indegree.get(child) === 0) queue.push(child)
      }
    }
    if (queue.length !== jobs.length)
      throw new Error("Dependency map contains a cycle")
  }

  const rows = new Map<number, number>()
  const columns = Math.min(4, Math.ceil(Math.sqrt(jobs.length)))
  const nodes: PipelineGraph["nodes"] = jobs.map((job, index) => {
    const level = levels.get(String(job.id)) ?? 0
    const row = rows.get(level) ?? 0
    rows.set(level, row + 1)
    return {
      id: String(job.id),
      type: "job",
      position: mapping
        ? { x: level * PIPELINE_COLUMN_GAP, y: row * PIPELINE_ROW_GAP }
        : {
            x: (index % columns) * PIPELINE_COLUMN_GAP,
            y: Math.floor(index / columns) * PIPELINE_ROW_GAP,
          },
      data: { job, state: getState(job), durationMs: durationMs(job, now) },
    }
  })

  return { nodes, edges, dependencySource: mapping?.source ?? null }
}

export function formatDuration(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value < 0) return "—"
  const seconds = Math.floor(value / 1000)
  return seconds < 60
    ? `${seconds}s`
    : `${Math.floor(seconds / 60)}m ${seconds % 60}s`
}
