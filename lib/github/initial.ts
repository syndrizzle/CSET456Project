import type { RunJobs, RunsPage } from "./types"

export type Settled<T> = { ok: true; value: T } | { ok: false; message: string }

/**
 * Data the server starts loading for a deep link. Both promises stream to the
 * browser, so the first runs and jobs need no extra round trip after hydration.
 */
export type InitialData = {
  runs: Promise<Settled<RunsPage>>
  jobs: Promise<Settled<RunJobs> | undefined>
}

/** Deep-link data once the server has resolved it. */
export type ResolvedData = {
  runs: Settled<RunsPage>
  jobs?: Settled<RunJobs>
}

/** The run a workspace opens: the requested one, or the newest. */
export function initialRun(page: RunsPage, run: number | null) {
  return page.runs.find((candidate) => candidate.id === run) ?? page.runs[0]
}

export function unwrap<T>(result: Settled<T>): T {
  if (result.ok) return result.value
  throw new Error(result.message)
}
