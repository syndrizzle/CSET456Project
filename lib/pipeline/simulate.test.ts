import { describe, expect, it } from "vitest"

import { toPipelineGraph, type Job } from "./model"
import { buildModel, opportunities, simulate } from "./simulate"

const at = (seconds: number) =>
  new Date(Date.parse("2026-12-03T10:00:00Z") + seconds * 1000).toISOString()

function job(
  id: number,
  name: string,
  start: number | null,
  end: number | null,
  conclusion = "success"
): Job {
  return {
    id,
    name,
    status: "completed",
    conclusion,
    started_at: start === null ? null : at(start),
    completed_at: end === null ? null : at(end),
    steps: [],
  }
}

/**
 * Synthetic run, not a GitHub execution:
 *   changes (0–10) → build (12–72) → deploy (80–90)
 *                  → lint  (11–31) ↗
 * build waited 2 s for a runner, lint 1 s, deploy 8 s.
 */
const jobs = [
  job(1, "changes", 0, 10),
  job(2, "build", 12, 72),
  job(3, "lint", 11, 31),
  job(4, "deploy", 80, 90),
]
const needs = { "1": [], "2": ["1"], "3": ["1"], "4": ["2", "3"] }
const graph = toPipelineGraph(jobs, { source: "synthetic fixture", needs })
const finished = { status: "completed", attempt: 1 }

function model(input = graph) {
  const built = buildModel(input, finished)
  if (!built.ok) throw new Error(built.reason)
  return built.model
}

describe("buildModel", () => {
  it("measures runner waits from each job's last dependency", () => {
    const { jobs: modelled, origin, observedFinish } = model()
    expect(observedFinish - origin).toBe(90_000)
    expect(["1", "2", "3", "4"].map((id) => modelled.get(id)!.queueMs)).toEqual(
      [0, 2_000, 1_000, 8_000]
    )
  })

  it.each([
    [
      "unverified dependencies",
      toPipelineGraph(jobs),
      finished,
      "could not be verified",
    ],
    [
      "an unfinished run",
      graph,
      { status: "in_progress", attempt: 1 },
      "finished",
    ],
    ["a re-run attempt", graph, { status: "completed", attempt: 2 }, "Re-run"],
    [
      "a run without timing",
      toPipelineGraph([job(1, "only", null, null)], {
        source: "synthetic fixture",
        needs: { "1": [] },
      }),
      finished,
      "timing",
    ],
  ])("declines %s", (_, input, run, reason) => {
    const built = buildModel(input, run)
    expect(built.ok).toBe(false)
    expect(!built.ok && built.reason).toContain(reason)
  })
})

describe("simulate", () => {
  it("reproduces the observed run when nothing changes", () => {
    const result = simulate(model())
    expect(result.durationMs).toBe(90_000)
    expect(result.criticalPath).toEqual(["1", "2", "4"])
    for (const original of jobs)
      expect(result.timing.get(String(original.id))!.end).toBe(
        Date.parse(original.completed_at!)
      )
  })

  it("moves the bottleneck when the critical job gets faster", () => {
    const result = simulate(model(), { "2": 10_000 })
    // build now ends at 22 s; lint (31 s) decides when deploy can start.
    expect(result.durationMs).toBe(49_000)
    expect(result.criticalPath).toEqual(["1", "3", "4"])
    expect(simulate(model(), { "2": 0 }).criticalPath).toEqual(["1", "3", "4"])
    expect(simulate(model(), { "2": 0 }).durationMs).toBe(49_000)
  })

  it("never gains time from speeding up a job with slack", () => {
    expect(simulate(model(), { "3": 0 }).durationMs).toBe(90_000)
    expect(simulate(model(), { "3": 60_000 }).durationMs).toBe(90_000)
    expect(simulate(model(), { "3": 70_000 }).durationMs).toBe(99_000)
  })

  it("treats negative overrides as zero", () => {
    expect(simulate(model(), { "2": -5 }).durationMs).toBe(
      simulate(model(), { "2": 0 }).durationMs
    )
  })

  it("passes skipped and untimed jobs through instantly", () => {
    const withSkip = toPipelineGraph(
      [
        ...jobs,
        job(5, "notify", null, null, "skipped"),
        job(6, "cancelled", null, null, "cancelled"),
      ],
      {
        source: "synthetic fixture",
        needs: { ...needs, "5": ["4"], "6": ["4"] },
      }
    )
    const built = model(withSkip)
    expect(built.untimed).toEqual(["6"])
    expect(simulate(built).durationMs).toBe(90_000)
    expect(simulate(built).criticalPath).toEqual(["1", "2", "4"])
  })
})

describe("opportunities", () => {
  it("ranks jobs by what speeding them up could save", () => {
    const ranked = opportunities(model())
    expect(ranked.map(({ id }) => id)).toEqual(["2", "1", "4", "3"])
    expect(ranked[0]).toMatchObject({
      instantMs: 41_000,
      halvedMs: 30_000,
      slackMs: 0,
    })
    expect(ranked.find(({ id }) => id === "3")).toMatchObject({
      instantMs: 0,
      halvedMs: 0,
      slackMs: 41_000,
    })
  })
})
