import { describe, expect, it } from "vitest"
import {
  durationMs,
  formatDuration,
  getState,
  toPipelineGraph,
  type Job,
} from "./model"

const start = "2026-10-22T10:00:00Z"
const end = "2026-10-22T10:01:30Z"
function job(id: number, overrides: Partial<Job> = {}): Job {
  return {
    id,
    name: `Job ${id}`,
    status: "completed",
    conclusion: "success",
    started_at: start,
    completed_at: end,
    steps: [],
    ...overrides,
  }
}

describe("execution state", () => {
  it.each([
    ["completed", "success", "success"],
    ["completed", "failure", "failure"],
    ["completed", "timed_out", "failure"],
    ["completed", "startup_failure", "failure"],
    ["completed", "action_required", "failure"],
    ["completed", "skipped", "skipped"],
    ["completed", "cancelled", "cancelled"],
    ["completed", "neutral", "neutral"],
    ["completed", "stale", "unknown"],
    ["completed", null, "unknown"],
    ["in_progress", null, "running"],
    ["queued", null, "queued"],
    ["pending", null, "queued"],
    ["waiting", null, "waiting"],
    ["new-provider-status", "success", "unknown"],
  ])("maps %s / %s to %s", (status, conclusion, state) => {
    expect(getState({ status, conclusion })).toBe(state)
  })
})

describe("timing", () => {
  it("uses completed timing, and an explicit clock for running work", () => {
    expect(durationMs(job(1), Date.parse(end))).toBe(90_000)
    expect(
      durationMs(
        job(1, { status: "in_progress", conclusion: null, completed_at: null }),
        Date.parse(end)
      )
    ).toBe(90_000)
    expect(durationMs(job(1, { completed_at: start }), Date.parse(end))).toBe(0)
  })
  it.each([
    { started_at: null },
    { started_at: "invalid" },
    { completed_at: "invalid" },
    { started_at: end, completed_at: start },
    { status: "completed", completed_at: null },
    { status: "queued", completed_at: null },
    { conclusion: "skipped" },
  ])("does not invent timing for %j", (overrides) => {
    expect(durationMs(job(1, overrides), Date.parse(end))).toBeNull()
  })
  it("formats unknown, zero, minute boundaries and long durations", () => {
    expect(
      [null, -1, NaN, 0, 59_999, 60_000, 3_661_000].map(formatDuration)
    ).toEqual(["—", "—", "—", "0s", "59s", "1m 0s", "61m 1s"])
  })
})

describe("graph correctness", () => {
  it("never infers edges from response order or timing", () => {
    const graph = toPipelineGraph([job(2), job(1)])
    expect(graph.edges).toEqual([])
    expect(graph.dependencySource).toBeNull()
    expect(graph.nodes.map((n) => n.id)).toEqual(["1", "2"])
    expect(graph.nodes.map((n) => n.position)).toEqual([
      { x: 0, y: 0 },
      { x: 320, y: 0 },
    ])
  })
  it("preserves parallel branches and a join even when input is out of order", () => {
    const graph = toPipelineGraph([job(4), job(3), job(1), job(2)], {
      source: "Controlled fixture, explicitly mapped execution IDs",
      needs: { "1": [], "2": ["1"], "3": ["1"], "4": ["2", "3"] },
    })
    expect(graph.edges.map((edge) => [edge.source, edge.target])).toEqual([
      ["1", "2"],
      ["1", "3"],
      ["2", "4"],
      ["3", "4"],
    ])
    expect(graph.nodes.map((n) => n.position.x)).toEqual([0, 320, 320, 640])
    expect(graph.nodes[1].position.y).not.toBe(graph.nodes[2].position.y)
    expect(graph.dependencySource).toContain("Controlled fixture")
  })
  it("preserves steps and raw provider outcomes for inspection", () => {
    const failed = job(1, {
      conclusion: "timed_out",
      steps: [
        {
          number: 1,
          name: "Tests",
          status: "completed",
          conclusion: "failure",
          started_at: start,
          completed_at: end,
        },
      ],
    })
    const graph = toPipelineGraph([failed])
    expect(graph.nodes[0].data.state).toBe("failure")
    expect(graph.nodes[0].data.job).toEqual(failed)
    expect(graph.nodes[0].data.durationMs).toBe(90_000)
  })
  it("handles empty runs and does not mutate caller data", () => {
    expect(toPipelineGraph([])).toEqual({
      nodes: [],
      edges: [],
      dependencySource: null,
    })
    const jobs = [job(2), job(1)]
    const original = structuredClone(jobs)
    expect(toPipelineGraph(jobs)).toEqual(toPipelineGraph([...jobs].reverse()))
    expect(jobs).toEqual(original)
  })
  it("deduplicates a repeated dependency", () => {
    expect(
      toPipelineGraph([job(1), job(2)], {
        source: "fixture",
        needs: { "1": [], "2": ["1", "1"] },
      }).edges
    ).toHaveLength(1)
  })
  it.each([
    { "1": ["2"], "2": ["1"] },
    { "1": ["1"], "2": [] },
  ])("rejects cycles rather than hanging", (needs) => {
    expect(() =>
      toPipelineGraph([job(1), job(2)], { source: "fixture", needs })
    ).toThrow("cycle")
  })
  it("rejects missing references and incomplete or extra mappings", () => {
    expect(() =>
      toPipelineGraph([job(1)], { source: "fixture", needs: { "1": ["9"] } })
    ).toThrow("Unknown dependency")
    expect(() =>
      toPipelineGraph([job(1)], { source: "fixture", needs: {} })
    ).toThrow("every execution job")
    expect(() =>
      toPipelineGraph([job(1)], {
        source: "fixture",
        needs: { "1": [], "9": [] },
      })
    ).toThrow("every execution job")
    expect(() =>
      toPipelineGraph([job(1)], { source: "", needs: { "1": [] } })
    ).toThrow()
  })
  it("rejects duplicate IDs, malformed data, and oversized inputs", () => {
    expect(() => toPipelineGraph([job(1), job(1)])).toThrow("Duplicate")
    for (const input of [
      null,
      {},
      [{ id: -1 }],
      [job(Number.MAX_SAFE_INTEGER + 1)],
      [job(1, { steps: [{ number: 0 } as never] })],
      Array.from({ length: 501 }, (_, i) => job(i + 1)),
    ]) {
      expect(() => toPipelineGraph(input)).toThrow()
    }
  })
})
