import type { PipelineGraph } from "./model"

/**
 * What-if simulation for one finished run attempt.
 *
 * The model replays the run from its verified dependency graph. Each job
 * becomes ready when its last dependency finishes, waits as long as it
 * actually waited for a runner, then runs for its observed (or overridden)
 * duration. With no overrides it reproduces the observed timing exactly, so
 * every difference comes only from the durations someone changes.
 *
 * It assumes runner waits stay the same and that jobs are independent apart
 * from `needs`. Concurrency limits, shared caches and runner contention are
 * not modelled.
 */

type Span = { start: number; end: number }

export type ModelJob = {
  id: string
  name: string
  parents: string[]
  children: string[]
  /** Observed timing, or null for jobs that never ran (skipped, not started). */
  observed: Span | null
  /** Time between becoming ready and starting, as observed. */
  queueMs: number
  durationMs: number
}

export type RunModel = {
  origin: number
  observedFinish: number
  /** Topological order. */
  order: string[]
  jobs: Map<string, ModelJob>
  /** Jobs that were not skipped but have no usable timing; treated as instant. */
  untimed: string[]
}

export type Unavailable = { ok: false; reason: string }

export type Simulation = {
  finish: number
  durationMs: number
  timing: Map<string, { ready: number; start: number; end: number }>
  /** Jobs that decide when the run ends, first to last. */
  criticalPath: string[]
}

export type Opportunity = {
  id: string
  durationMs: number
  /** Run time saved if this job took no time at all: the upper bound. */
  instantMs: number
  /** Run time saved if this job took half as long. */
  halvedMs: number
  /** How much longer this job could take without delaying the run. */
  slackMs: number
}

function span(job: PipelineGraph["nodes"][number]["data"]["job"]) {
  if (job.conclusion === "skipped") return null
  const start = job.started_at ? Date.parse(job.started_at) : NaN
  const end = job.completed_at ? Date.parse(job.completed_at) : NaN
  return Number.isFinite(start) && Number.isFinite(end) && end >= start
    ? { start, end }
    : null
}

export function buildModel(
  graph: PipelineGraph,
  run: { status: string; attempt: number }
): { ok: true; model: RunModel } | Unavailable {
  if (!graph.dependencySource)
    return {
      ok: false,
      reason:
        "Job dependencies for this run could not be verified, so rill cannot tell which jobs wait for which.",
    }
  if (run.status !== "completed")
    return {
      ok: false,
      reason:
        "The simulator replays finished runs. Open it again once this run completes.",
    }
  if (run.attempt > 1)
    return {
      ok: false,
      reason:
        "Re-run attempts can carry timings from earlier attempts, so they are not simulated.",
    }

  const jobs = new Map<string, ModelJob>()
  for (const node of graph.nodes) {
    const observed = span(node.data.job)
    jobs.set(node.id, {
      id: node.id,
      name: node.data.job.name,
      parents: [],
      children: [],
      observed,
      queueMs: 0,
      durationMs: observed ? observed.end - observed.start : 0,
    })
  }
  for (const edge of graph.edges) {
    jobs.get(edge.target)?.parents.push(edge.source)
    jobs.get(edge.source)?.children.push(edge.target)
  }
  const timed = [...jobs.values()].filter((job) => job.observed)
  if (!timed.length)
    return { ok: false, reason: "No job in this run has timing data." }

  // Kahn's algorithm; the graph was already validated as acyclic.
  const indegree = new Map(
    [...jobs].map(([id, job]) => [id, job.parents.length])
  )
  const order = [...jobs.keys()].filter((id) => indegree.get(id) === 0)
  for (let index = 0; index < order.length; index++)
    for (const child of jobs.get(order[index])!.children) {
      indegree.set(child, indegree.get(child)! - 1)
      if (indegree.get(child) === 0) order.push(child)
    }
  if (order.length !== jobs.size)
    return { ok: false, reason: "The dependency graph is inconsistent." }

  const origin = Math.min(...timed.map((job) => job.observed!.start))
  const observedEnd = new Map<string, number>()
  for (const id of order) {
    const job = jobs.get(id)!
    const ready = Math.max(
      origin,
      ...job.parents.map((p) => observedEnd.get(p)!)
    )
    if (job.observed) {
      job.queueMs = Math.max(0, job.observed.start - ready)
      observedEnd.set(id, job.observed.end)
    } else observedEnd.set(id, ready)
  }

  return {
    ok: true,
    model: {
      origin,
      observedFinish: Math.max(...timed.map((job) => job.observed!.end)),
      order,
      jobs,
      untimed: graph.nodes
        .filter(
          (node) =>
            node.data.job.conclusion !== "skipped" &&
            !jobs.get(node.id)!.observed
        )
        .map((node) => node.id),
    },
  }
}

/** Replay the run with some job durations replaced (milliseconds by job id). */
export function simulate(
  model: RunModel,
  overrides: Record<string, number> = {}
): Simulation {
  const timing: Simulation["timing"] = new Map()
  for (const id of model.order) {
    const job = model.jobs.get(id)!
    const ready = Math.max(
      model.origin,
      ...job.parents.map((parent) => timing.get(parent)!.end)
    )
    if (!job.observed) {
      timing.set(id, { ready, start: ready, end: ready })
      continue
    }
    const duration = Math.max(0, overrides[id] ?? job.durationMs)
    const start = ready + job.queueMs
    timing.set(id, { ready, start, end: start + duration })
  }

  // The last job to finish, then repeatedly the dependency it waited on.
  let last = model.order[0]
  for (const id of model.order)
    if (timing.get(id)!.end > timing.get(last)!.end) last = id
  const path = [last]
  for (;;) {
    const job = model.jobs.get(path[0])!
    const { ready } = timing.get(job.id)!
    if (ready === model.origin && !job.parents.length) break
    const parent = job.parents.find((id) => timing.get(id)!.end === ready)
    if (!parent) break
    path.unshift(parent)
  }
  const finish = timing.get(last)!.end
  return {
    finish,
    durationMs: finish - model.origin,
    timing,
    criticalPath: path.filter((id) => model.jobs.get(id)!.observed),
  }
}

/** For every timed job: how much the run could gain from speeding it up. */
export function opportunities(model: RunModel): Opportunity[] {
  const baseline = simulate(model)
  // Latest each job may end without moving the finish (backward pass).
  const latest = new Map<string, number>()
  for (const id of [...model.order].reverse()) {
    const job = model.jobs.get(id)!
    latest.set(
      id,
      Math.min(
        baseline.finish,
        ...job.children.map((child) => {
          const next = model.jobs.get(child)!
          return latest.get(child)! - next.durationMs - next.queueMs
        })
      )
    )
  }
  return model.order
    .map((id) => model.jobs.get(id)!)
    .filter((job) => job.observed)
    .map((job) => ({
      id: job.id,
      durationMs: job.durationMs,
      instantMs: baseline.finish - simulate(model, { [job.id]: 0 }).finish,
      halvedMs:
        baseline.finish -
        simulate(model, { [job.id]: Math.round(job.durationMs / 2) }).finish,
      slackMs: Math.max(
        0,
        latest.get(job.id)! - baseline.timing.get(job.id)!.end
      ),
    }))
    .sort(
      (a, b) =>
        b.instantMs - a.instantMs ||
        b.halvedMs - a.halvedMs ||
        a.slackMs - b.slackMs
    )
}
