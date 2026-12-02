"use client"

import { useEffect, useRef, useState } from "react"

import { rememberRepository } from "@/hooks/use-recent-repositories"
import {
  locationUrl,
  parseLocation,
  type WorkspaceLocation,
} from "@/lib/github/location"
import { initialRun, type ResolvedData } from "@/lib/github/initial"
import type { RunFilter } from "@/lib/github/run-filter"
import type { RunJobs, RunsPage, WorkflowRun } from "@/lib/github/types"
import { requestCache } from "@/lib/request-cache"

type RequestState<T> =
  | { state: "idle" }
  | { state: "loading"; previous?: T }
  | { state: "error"; message: string; previous?: T }
  | { state: "ready"; data: T }

type Query = { repository: string; page: number; status: RunFilter | null }
type HistoryMode = "push" | "replace" | "none"

// Client cache lifetimes (ms). Finished attempts never change, so keep them.
const RUNS_TTL = 15_000
const ACTIVE_JOBS_TTL = 3_000
// Live updates for unfinished runs while the page is visible.
const ACTIVE_JOBS_POLL = 5_000
const ACTIVE_RUNS_POLL = 20_000

const runsCache = requestCache<RunsPage>()
const jobsCache = requestCache<RunJobs>()

async function request<T>(
  resource: "runs" | "jobs",
  params: Record<string, string>
): Promise<T> {
  const response = await fetch(
    `/api/github/${resource}?${new URLSearchParams(params)}`
  )
  const data = await response.json()
  if (response.ok) return data as T
  if (
    data &&
    typeof data === "object" &&
    "error" in data &&
    typeof data.error === "string"
  )
    throw new Error(data.error)
  throw new Error("Could not load GitHub data. Try again.")
}

function errorMessage(error: unknown) {
  if (error instanceof TypeError)
    return "Could not connect to rill. Check your connection and try again."
  if (error instanceof Error && !(error instanceof SyntaxError))
    return error.message
  return "Could not load GitHub data. Try again."
}

function writeLocation(location: WorkspaceLocation, mode: HistoryMode) {
  const url = locationUrl(location)
  if (
    mode === "none" ||
    url === `${window.location.pathname}${window.location.search}`
  )
    return
  window.history[mode === "push" ? "pushState" : "replaceState"](null, "", url)
}

const runsKey = (
  repository: string,
  page: number,
  status: RunFilter | null = null
) => `${repository.toLowerCase()}:${page}:${status ?? "all"}`
const jobsKey = (repository: string, run: WorkflowRun) =>
  `${repository.toLowerCase()}:${run.id}:${run.run_attempt}`

const jobsTtl = (jobs: RunJobs) =>
  jobs.status === "completed" ? Infinity : ACTIVE_JOBS_TTL

/** The workspace a resolved deep link opens on, before any client request. */
function resolvedState(location: WorkspaceLocation, resolved: ResolvedData) {
  const runs = resolved.runs
  const selection = runs.ok
    ? (initialRun(runs.value, location.run) ?? null)
    : null
  const history: RequestState<RunsPage> = runs.ok
    ? { state: "ready", data: runs.value }
    : { state: "error", message: runs.message }
  const jobs: RequestState<RunJobs> = !resolved.jobs
    ? { state: "idle" }
    : resolved.jobs.ok
      ? { state: "ready", data: resolved.jobs.value }
      : { state: "error", message: resolved.jobs.message }
  return { selection, history, jobs }
}

/** Keep server-rendered results for later navigation within the session. */
function adopt(
  resolved: ReturnType<typeof resolvedState>,
  status: RunFilter | null
) {
  if (resolved.history.state !== "ready") return
  const page = resolved.history.data
  runsCache.seed(
    runsKey(page.repository, 1, status),
    Promise.resolve(page),
    () => RUNS_TTL
  )
  if (resolved.selection && resolved.jobs.state === "ready")
    jobsCache.seed(
      jobsKey(page.repository, resolved.selection),
      Promise.resolve(resolved.jobs.data),
      jobsTtl
    )
}

function readRuns(
  repository: string,
  page: number,
  status: RunFilter | null,
  fresh = false
) {
  return runsCache.get(
    runsKey(repository, page, status),
    () =>
      request<RunsPage>("runs", {
        repository,
        page: String(page),
        ...(status && { status }),
        ...(fresh && { fresh: "1" }),
      }),
    { ttl: () => RUNS_TTL, fresh }
  )
}

function readJobs(repository: string, run: WorkflowRun, fresh = false) {
  return jobsCache.get(
    jobsKey(repository, run),
    () =>
      request<RunJobs>("jobs", {
        repository,
        run: String(run.id),
        attempt: String(run.run_attempt),
        ...(fresh && { fresh: "1" }),
      }),
    { ttl: jobsTtl, fresh }
  )
}

/** Warm the job cache for a run the pointer or focus is about to open. */
export function prefetchRun(repository: string, run: WorkflowRun) {
  readJobs(repository, run).catch(() => undefined)
}

function visible() {
  return document.visibilityState === "visible"
}

/** Run `update` on an interval and as soon as the tab becomes visible again. */
function poll(update: () => Promise<void>, interval: number) {
  const timer = setInterval(update, interval)
  const onVisible = () => void (visible() && update())
  document.addEventListener("visibilitychange", onVisible)
  return () => {
    clearInterval(timer)
    document.removeEventListener("visibilitychange", onVisible)
  }
}

export function useGitHubRuns(
  initial: WorkspaceLocation,
  resolvedData?: ResolvedData
) {
  // Fixed at mount: the server-resolved deep link, if there was one.
  const [resolved] = useState(
    () => resolvedData && resolvedState(initial, resolvedData)
  )
  const [query, setQuery] = useState<Query | null>(() =>
    initial.repository
      ? {
          repository: initial.repository,
          page: 1,
          status: initial.status ?? null,
        }
      : null
  )
  // Read by selectRun, which writes the URL outside a render.
  const status = useRef<RunFilter | null>(initial.status ?? null)
  const [history, setHistory] = useState<RequestState<RunsPage>>(
    () =>
      resolved?.history ??
      (initial.repository ? { state: "loading" } : { state: "idle" })
  )
  const [selection, setSelection] = useState<WorkflowRun | null>(
    () => resolved?.selection ?? null
  )
  const [jobs, setJobs] = useState<RequestState<RunJobs>>(
    () => resolved?.jobs ?? { state: "idle" }
  )
  // Responses for superseded selections are ignored rather than aborted, so
  // shared cache entries still complete for the next time they are needed.
  const historyRequest = useRef(0)
  const jobRequest = useRef(0)

  async function selectRun(
    repository: string,
    run: WorkflowRun,
    previous?: RunJobs,
    mode: HistoryMode = "replace"
  ) {
    const id = ++jobRequest.current
    const cached = jobsCache.peek(jobsKey(repository, run))
    setSelection(run)
    writeLocation({ repository, run: run.id, status: status.current }, mode)
    // A finished, cached attempt opens instantly with no request at all.
    if (cached && !previous) setJobs({ state: "ready", data: cached })
    else setJobs({ state: "loading", previous: previous ?? cached })
    try {
      const data = await readJobs(repository, run, !!previous)
      if (id === jobRequest.current) setJobs({ state: "ready", data })
    } catch (error) {
      if (id === jobRequest.current)
        setJobs({
          state: "error",
          message: errorMessage(error),
          previous: previous ?? cached,
        })
    }
  }

  async function loadRuns(
    repository: string,
    page = 1,
    {
      run = null,
      mode = "push",
      fresh = false,
      filter = null,
    }: {
      run?: number | null
      mode?: HistoryMode
      fresh?: boolean
      filter?: RunFilter | null
    } = {}
  ) {
    const id = ++historyRequest.current
    jobRequest.current++
    status.current = filter
    const cached = fresh
      ? undefined
      : runsCache.peek(runsKey(repository, page, filter))
    setQuery({ repository, page, status: filter })
    setHistory(cached ? { state: "ready", data: cached } : { state: "loading" })
    setSelection(null)
    setJobs({ state: "idle" })
    writeLocation({ repository, run, status: filter }, mode)
    try {
      const data = await readRuns(repository, page, filter, fresh)
      if (id !== historyRequest.current) return
      setHistory({ state: "ready", data })
      rememberRepository(data.repository)
      const selected = initialRun(data, run)
      if (selected) void selectRun(data.repository, selected)
      else
        writeLocation(
          { repository: data.repository, run: null, status: filter },
          "replace"
        )
    } catch (error) {
      if (id === historyRequest.current)
        setHistory({ state: "error", message: errorMessage(error) })
    }
  }

  /** Ignore every response that is still in flight. */
  function invalidate() {
    historyRequest.current++
    jobRequest.current++
  }

  function reset(mode: HistoryMode = "push") {
    invalidate()
    status.current = null
    setQuery(null)
    setHistory({ state: "idle" })
    setSelection(null)
    setJobs({ state: "idle" })
    writeLocation({ repository: null, run: null }, mode)
  }

  const handlers = useRef({ loadRuns, reset, invalidate })
  useEffect(() => {
    handlers.current = { loadRuns, reset, invalidate }
  })

  useEffect(() => {
    if (resolved) {
      adopt(resolved, initial.status ?? null)
      if (resolved.history.state === "ready") {
        const { repository } = resolved.history.data
        rememberRepository(repository)
        writeLocation(
          {
            repository,
            run: resolved.selection?.id ?? null,
            status: initial.status,
          },
          "replace"
        )
      }
    } else if (initial.repository)
      void handlers.current.loadRuns(initial.repository, 1, {
        run: initial.run,
        mode: "none",
        filter: initial.status,
      })
    function onPopState() {
      const location = parseLocation(
        new URLSearchParams(window.location.search)
      )
      if (location.repository)
        void handlers.current.loadRuns(location.repository, 1, {
          run: location.run,
          mode: "none",
          filter: location.status,
        })
      else handlers.current.reset("none")
    }
    window.addEventListener("popstate", onPopState)
    return () => {
      window.removeEventListener("popstate", onPopState)
      handlers.current.invalidate()
    }
    // The server-provided location is only an initial value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Live updates: unfinished work quietly refreshes while the tab is visible.
  const repository = history.state === "ready" ? history.data.repository : null
  const page = query?.page ?? 1
  const filter = query?.status ?? null
  const jobsActive = jobs.state === "ready" && jobs.data.status !== "completed"
  const historyActive =
    history.state === "ready" &&
    history.data.runs.some((run) => run.status !== "completed")

  useEffect(() => {
    if (!jobsActive || !selection || !repository) return
    const id = jobRequest.current
    let busy = false
    const update = async () => {
      if (busy || !visible()) return
      busy = true
      try {
        const data = await readJobs(repository, selection)
        if (id !== jobRequest.current) return
        setJobs({ state: "ready", data })
        // The run just finished: pick up its final status and timing.
        if (data.status === "completed") {
          const runs = await readRuns(repository, page, filter, true)
          if (id === jobRequest.current)
            setHistory({ state: "ready", data: runs })
        }
      } catch {
        // Keep the last snapshot; the next tick tries again.
      } finally {
        busy = false
      }
    }
    return poll(update, ACTIVE_JOBS_POLL)
  }, [jobsActive, selection, repository, page, filter])

  useEffect(() => {
    if (!historyActive || !repository) return
    const id = historyRequest.current
    let busy = false
    const update = async () => {
      if (busy || !visible()) return
      busy = true
      try {
        const data = await readRuns(repository, page, filter, true)
        if (id === historyRequest.current) setHistory({ state: "ready", data })
      } catch {
        // A failed background update leaves the current list in place.
      } finally {
        busy = false
      }
    }
    return poll(update, ACTIVE_RUNS_POLL)
  }, [historyActive, repository, page, filter])

  return { query, history, selection, jobs, loadRuns, selectRun, reset }
}
