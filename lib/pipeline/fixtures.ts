import { toPipelineGraph, type Job, type VerifiedDependencies } from "./model"

export type Scenario = "failure" | "success" | "running"
export const FIXTURE_NOW = Date.parse("2026-10-22T10:01:18Z")
const names = [
  "Build application",
  "Unit tests",
  "Docker image",
  "Security scan",
  "Deploy preview",
]
const commands = [
  "bun run build",
  "bun run test",
  "docker build .",
  "trivy image pipelens:demo",
  "wrangler preview",
]
const dependencies: VerifiedDependencies = {
  source:
    "Hand-authored demo fixture; execution IDs mapped explicitly. Not a GitHub workflow.",
  needs: { "1": [], "2": [], "3": ["1", "2"], "4": ["3"], "5": ["4"] },
}

/** Synthetic execution data for UI development, never represented as live runs. */
export function fixtureGraph(scenario: Scenario) {
  const jobs: Job[] = names.map((name, index) => {
    const skipped = scenario === "failure" && index > 1
    const running = scenario === "running" && index === 2
    const queued = scenario === "running" && index > 2
    const conclusion = skipped
      ? "skipped"
      : running || queued
        ? null
        : scenario === "failure" && index === 1
          ? "failure"
          : "success"
    const status = running ? "in_progress" : queued ? "queued" : "completed"
    const started_at =
      skipped || queued ? null : `2026-10-22T10:0${Math.max(0, index - 1)}:00Z`
    const completed_at =
      skipped || queued || running
        ? null
        : `2026-10-22T10:0${Math.max(0, index - 1)}:30Z`
    return {
      id: index + 1,
      name,
      status,
      conclusion,
      started_at,
      completed_at,
      steps: [
        {
          number: 1,
          name: commands[index],
          status,
          conclusion,
          started_at,
          completed_at,
        },
      ],
    }
  })
  return toPipelineGraph(jobs, dependencies, FIXTURE_NOW)
}
