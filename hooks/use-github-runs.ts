"use client"

import { useEffect, useRef, useState } from "react"

import type { RunJobs, RunsPage, WorkflowRun } from "@/lib/github/types"

type RequestState<T> =
  | { state: "idle" }
  | { state: "loading"; previous?: T }
  | { state: "error"; message: string; previous?: T }
  | { state: "ready"; data: T }

type Query = { repository: string; page: number }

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

export function useGitHubRuns() {
  const [query, setQuery] = useState<Query | null>(null)
  const [history, setHistory] = useState<RequestState<RunsPage>>({
    state: "idle",
  })
  const [selection, setSelection] = useState<WorkflowRun | null>(null)
  const [jobs, setJobs] = useState<RequestState<RunJobs>>({ state: "idle" })
  const historyRequest = useRef<AbortController>(null)
  const jobRequest = useRef<AbortController>(null)

  useEffect(
    () => () => {
      historyRequest.current?.abort()
      jobRequest.current?.abort()
    },
    []
  )

  async function selectRun(
    repository: string,
    run: WorkflowRun,
    previous?: RunJobs
  ) {
    jobRequest.current?.abort()
    const controller = new AbortController()
    jobRequest.current = controller
    setSelection(run)
    setJobs({ state: "loading", previous })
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

  async function loadRuns(repository: string, page = 1) {
    historyRequest.current?.abort()
    jobRequest.current?.abort()
    const controller = new AbortController()
    historyRequest.current = controller
    setQuery({ repository, page })
    setHistory({ state: "loading" })
    setSelection(null)
    setJobs({ state: "idle" })
    try {
      const data = await request<RunsPage>(
        "runs",
        { repository, page: String(page) },
        controller.signal
      )
      if (controller.signal.aborted) return
      setHistory({ state: "ready", data })
      if (data.runs[0]) void selectRun(data.repository, data.runs[0])
    } catch (error) {
      if (!controller.signal.aborted)
        setHistory({ state: "error", message: errorMessage(error) })
    }
  }

  function showDemo() {
    historyRequest.current?.abort()
    jobRequest.current?.abort()
    setQuery(null)
    setHistory({ state: "idle" })
    setSelection(null)
    setJobs({ state: "idle" })
  }

  return { query, history, selection, jobs, loadRuns, selectRun, showDemo }
}
