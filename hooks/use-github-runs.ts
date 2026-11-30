"use client"

import { useEffect, useRef, useState } from "react"

import { rememberRepository } from "@/hooks/use-recent-repositories"
import {
  locationUrl,
  parseLocation,
  type WorkspaceLocation,
} from "@/lib/github/location"
import type { RunJobs, RunsPage, WorkflowRun } from "@/lib/github/types"

type RequestState<T> =
  | { state: "idle" }
  | { state: "loading"; previous?: T }
  | { state: "error"; message: string; previous?: T }
  | { state: "ready"; data: T }

type Query = { repository: string; page: number }
type HistoryMode = "push" | "replace" | "none"

async function request<T>(
  resource: "runs" | "jobs",
  params: Record<string, string>,
  signal: AbortSignal
): Promise<T> {
  const response = await fetch(
    `/api/github/${resource}?${new URLSearchParams(params)}`,
    { signal }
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

export function useGitHubRuns(initial: WorkspaceLocation) {
  const [query, setQuery] = useState<Query | null>(() =>
    initial.repository ? { repository: initial.repository, page: 1 } : null
  )
  const [history, setHistory] = useState<RequestState<RunsPage>>(() =>
    initial.repository ? { state: "loading" } : { state: "idle" }
  )
  const [selection, setSelection] = useState<WorkflowRun | null>(null)
  const [jobs, setJobs] = useState<RequestState<RunJobs>>({ state: "idle" })
  const historyRequest = useRef<AbortController>(null)
  const jobRequest = useRef<AbortController>(null)

  async function selectRun(
    repository: string,
    run: WorkflowRun,
    previous?: RunJobs,
    mode: HistoryMode = "replace"
  ) {
    jobRequest.current?.abort()
    const controller = new AbortController()
    jobRequest.current = controller
    setSelection(run)
    setJobs({ state: "loading", previous })
    writeLocation({ repository, run: run.id }, mode)
    try {
      const data = await request<RunJobs>(
        "jobs",
        { repository, run: String(run.id), attempt: String(run.run_attempt) },
        controller.signal
      )
      if (!controller.signal.aborted) setJobs({ state: "ready", data })
    } catch (error) {
      if (!controller.signal.aborted)
        setJobs({ state: "error", message: errorMessage(error), previous })
    }
  }

  async function loadRuns(
    repository: string,
    page = 1,
    {
      run = null,
      mode = "push",
    }: { run?: number | null; mode?: HistoryMode } = {}
  ) {
    historyRequest.current?.abort()
    jobRequest.current?.abort()
    const controller = new AbortController()
    historyRequest.current = controller
    setQuery({ repository, page })
    setHistory({ state: "loading" })
    setSelection(null)
    setJobs({ state: "idle" })
    writeLocation({ repository, run }, mode)
    try {
      const data = await request<RunsPage>(
        "runs",
        { repository, page: String(page) },
        controller.signal
      )
      if (controller.signal.aborted) return
      setHistory({ state: "ready", data })
      rememberRepository(data.repository)
      const selected =
        data.runs.find((candidate) => candidate.id === run) ?? data.runs[0]
      if (selected) void selectRun(data.repository, selected)
      else writeLocation({ repository: data.repository, run: null }, "replace")
    } catch (error) {
      if (!controller.signal.aborted)
        setHistory({ state: "error", message: errorMessage(error) })
    }
  }

  function reset(mode: HistoryMode = "push") {
    historyRequest.current?.abort()
    jobRequest.current?.abort()
    setQuery(null)
    setHistory({ state: "idle" })
    setSelection(null)
    setJobs({ state: "idle" })
    writeLocation({ repository: null, run: null }, mode)
  }

  const handlers = useRef({ loadRuns, reset })
  useEffect(() => {
    handlers.current = { loadRuns, reset }
  })

  useEffect(() => {
    if (initial.repository)
      void handlers.current.loadRuns(initial.repository, 1, {
        run: initial.run,
        mode: "none",
      })
    function onPopState() {
      const location = parseLocation(
        new URLSearchParams(window.location.search)
      )
      if (location.repository)
        void handlers.current.loadRuns(location.repository, 1, {
          run: location.run,
          mode: "none",
        })
      else handlers.current.reset("none")
    }
    window.addEventListener("popstate", onPopState)
    return () => {
      window.removeEventListener("popstate", onPopState)
      historyRequest.current?.abort()
      jobRequest.current?.abort()
    }
    // The server-provided location is only an initial value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { query, history, selection, jobs, loadRuns, selectRun, reset }
}
