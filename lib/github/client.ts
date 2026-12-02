import { z } from "zod"

import { jobSchema, toPipelineGraph, type Job } from "../pipeline/model"
import type { JsonCache } from "./cache"
import { resolveDependencies } from "./dependencies"
import type { RunFilter } from "./run-filter"
import { parseRepository } from "./repository"
import type { RunJobs, RunsPage, WorkflowRun } from "./types"

const origin = "https://api.github.com"
const runPageSize = 20
const jobPageSize = 100
const maxJobs = 500
const jobLimitMessage = `This attempt exceeds the ${maxJobs}-job limit.`
// Cache lifetimes (seconds). Completed attempts no longer change on GitHub.
export const cacheTtl = {
  repository: 600,
  runs: 15,
  activeJobs: 4,
  completedJobs: 24 * 3600,
}
const workflowPath = /^\.github\/workflows\/[a-z\d_.-]+\.ya?ml$/i
const shaPattern = /^[a-f\d]{40}$/i
const workflowEvents = new Set(["push", "schedule", "workflow_dispatch"])
const id = z.number().int().positive()
const repositorySchema = z.object({
  full_name: z.string(),
  private: z.boolean(),
  visibility: z.string(),
})
const runSummary = z.object({
  id,
  run_attempt: id,
  run_number: id,
  name: z.string().nullable(),
  display_title: z.string(),
  head_branch: z.string().nullable(),
  head_sha: z.string().regex(shaPattern),
  event: z.string(),
  created_at: z.iso.datetime({ offset: true }),
  // Optional timing context; malformed values fall back to unknown durations.
  run_started_at: z.string().max(64).nullish(),
  updated_at: z.string().max(64).nullish(),
  status: z.string(),
  conclusion: z.string().nullable(),
})
const attemptSchema = z.object({
  id,
  run_attempt: id,
  status: z.string(),
  conclusion: z.string().nullable(),
  path: z.string(),
  event: z.string(),
  head_sha: z.string().regex(shaPattern),
  head_repository: z.object({ full_name: z.string() }).nullable(),
})
const runsSchema = z.object({
  workflow_runs: z.array(runSummary).max(runPageSize),
})
const githubJobSchema = jobSchema.extend({
  run_id: id,
  head_sha: z.string().regex(shaPattern),
  steps: jobSchema.shape.steps.nullable().transform((steps) => steps ?? []),
})
const jobsPageSchema = z.object({
  total_count: z.number().int().nonnegative(),
  jobs: z.array(githubJobSchema).max(jobPageSize),
})

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
  }
}

function hasNext(response: Response) {
  return /;\s*rel="next"/.test(response.headers.get("link") ?? "")
}

async function workflowText(response: Response) {
  if (!response.body) return ""
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let bytes = 0
  let text = ""
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return text + decoder.decode()
      bytes += value.byteLength
      if (bytes > 128 * 1024) {
        await reader.cancel()
        return ""
      }
      text += decoder.decode(value, { stream: true })
    }
  } finally {
    reader.releaseLock()
  }
}

export class GitHubClient {
  constructor(
    private readonly options: {
      signal?: AbortSignal
      token?: string
      fetch?: typeof fetch
      cache?: JsonCache
    } = {}
  ) {}

  private async request(path: string, accept = "application/vnd.github+json") {
    const headers = new Headers({
      Accept: accept,
      "User-Agent": "rill-ci-visualizer",
      "X-GitHub-Api-Version": "2026-03-10",
    })
    if (this.options.token)
      headers.set("Authorization", `Bearer ${this.options.token}`)
    const timeout = AbortSignal.timeout(6000)
    const signal = this.options.signal
      ? AbortSignal.any([this.options.signal, timeout])
      : timeout

    let response: Response
    try {
      response = await (this.options.fetch ?? fetch)(`${origin}${path}`, {
        headers,
        signal,
        cache: "no-store",
        redirect: "manual",
      })
    } catch {
      if (timeout.aborted)
        throw new GitHubError(
          "GitHub took too long to respond. Try again.",
          504
        )
      throw new GitHubError("Could not reach GitHub. Try again.", 502)
    }

    if (response.ok) return response

    const limited =
      response.status === 429 ||
      (response.status === 403 &&
        (response.headers.get("x-ratelimit-remaining") === "0" ||
          response.headers.has("retry-after")))
    await response.body?.cancel()
    if (response.status >= 300 && response.status < 400)
      throw new GitHubError(
        "GitHub redirected this request. Use the repository’s current URL.",
        404
      )
    if (limited)
      throw new GitHubError(
        "GitHub’s rate limit was reached. Try again later.",
        429
      )
    if (
      response.status === 404 ||
      response.status === 403 ||
      response.status === 451
    )
      throw new GitHubError(
        "GitHub could not find this public repository or run.",
        404
      )
    throw new GitHubError("GitHub could not return this data. Try again.", 502)
  }

  private async read<T>(response: Response, schema: z.ZodType<T>): Promise<T> {
    try {
      return schema.parse(await response.json())
    } catch {
      throw new GitHubError(
        "GitHub returned an incomplete or unexpected response. Try again.",
        502
      )
    }
  }

  private parse(input: string) {
    const repository = parseRepository(input)
    if (!repository)
      throw new GitHubError(
        "Enter a public GitHub repository as owner/repo.",
        400
      )
    return repository
  }

  /** Canonical name of a public repository; data is never returned otherwise. */
  private async publicRepository(repository: string) {
    const key = `repository:${repository.toLowerCase()}`
    const cached = await this.options.cache?.get<string>(key)
    if (cached) return cached
    const response = await this.request(`/repos/${repository}`)
    const info = await this.read(response, repositorySchema)
    if (info.private || info.visibility !== "public")
      throw new GitHubError(
        "GitHub could not find this public repository or run.",
        404
      )
    const canonical = parseRepository(info.full_name)
    if (!canonical || canonical !== info.full_name)
      throw new GitHubError(
        "GitHub returned an unexpected repository name.",
        502
      )
    await this.options.cache?.set(key, canonical, cacheTtl.repository)
    return canonical
  }

  private async cached<T>(
    key: string,
    fresh: boolean,
    load: () => Promise<{ value: T; ttl: number }>
  ): Promise<T> {
    if (!fresh) {
      const hit = await this.options.cache?.get<T>(key)
      if (hit) return hit
    }
    const { value, ttl } = await load()
    await this.options.cache?.set(key, value, ttl)
    return value
  }

  async listRuns(
    input: string,
    page: number,
    {
      fresh = false,
      status = null,
    }: { fresh?: boolean; status?: RunFilter | null } = {}
  ): Promise<RunsPage> {
    const requested = this.parse(input)
    const filter = status ? `&status=${status}` : ""
    return this.cached(
      `runs:${requested.toLowerCase()}:${page}:${status ?? "all"}`,
      fresh,
      async () => {
        // Visibility and history load together; history is discarded unless public.
        const history = this.request(
          `/repos/${requested}/actions/runs?per_page=${runPageSize}&page=${page}${filter}`
        ).then(async (response) => ({
          data: await this.read(response, runsSchema),
          hasMore: hasNext(response),
        }))
        history.catch(() => undefined)
        const repository = await this.publicRepository(requested)
        const { data, hasMore } = await history
        const runs: WorkflowRun[] = data.workflow_runs.map((run) => ({
          ...run,
          name: run.name || "Workflow run",
        }))
        return {
          value: { repository, runs, page, hasMore, fetchedAt: Date.now() },
          ttl: cacheTtl.runs,
        }
      }
    )
  }

  async listJobs(
    input: string,
    run: number,
    attempt: number,
    { fresh = false }: { fresh?: boolean } = {}
  ): Promise<RunJobs> {
    const requested = this.parse(input)
    return this.cached(
      `jobs:${requested.toLowerCase()}:${run}:${attempt}`,
      fresh,
      async () => {
        const value = await this.loadJobs(requested, run, attempt)
        return {
          value,
          ttl:
            value.status === "completed"
              ? cacheTtl.completedJobs
              : cacheTtl.activeJobs,
        }
      }
    )
  }

  private async loadJobs(
    requested: string,
    run: number,
    attempt: number
  ): Promise<RunJobs> {
    const attemptPath = `/repos/${requested}/actions/runs/${run}/attempts/${attempt}`
    const metadataRequest = this.request(attemptPath).then((response) =>
      this.read(response, attemptSchema)
    )
    // Start the workflow file as soon as the attempt names it, alongside job pages.
    const workflowRequest = metadataRequest
      .then(async (metadata) => {
        if (
          !workflowEvents.has(metadata.event) ||
          !workflowPath.test(metadata.path) ||
          metadata.head_repository?.full_name.toLowerCase() !==
            requested.toLowerCase()
        )
          return undefined
        const response = await this.request(
          `/repos/${requested}/contents/${metadata.path}?ref=${metadata.head_sha}`,
          "application/vnd.github.raw+json"
        )
        return workflowText(response)
      })
      .catch(() => undefined)
    const jobsRequest = this.fetchJobs(attemptPath, run)
    for (const pending of [metadataRequest, jobsRequest])
      pending.catch(() => {})
    // Repository errors (private, renamed, rate limited) explain the most.
    const repository = await this.publicRepository(requested)
    const [metadata, jobs, workflowSource] = await Promise.all([
      metadataRequest,
      jobsRequest,
      workflowRequest,
    ])
    if (metadata.id !== run || metadata.run_attempt !== attempt)
      throw new GitHubError(
        "GitHub returned a different run attempt. Try refreshing the run list.",
        502
      )

    const fetchedAt = Date.now()
    const executionJobs: Job[] = jobs.map((job) => ({
      ...job,
      logUrl: `https://github.com/${repository}/actions/runs/${run}/job/${job.id}`,
    }))
    let graph: RunJobs["graph"]
    try {
      graph = toPipelineGraph(executionJobs, undefined, fetchedAt)
    } catch {
      throw new GitHubError(
        "GitHub returned inconsistent job data. Try refreshing the run.",
        502
      )
    }

    const canVerify =
      executionJobs.length &&
      workflowEvents.has(metadata.event) &&
      metadata.head_repository?.full_name.toLowerCase() ===
        repository.toLowerCase() &&
      workflowPath.test(metadata.path) &&
      jobs.every((job) => job.head_sha === metadata.head_sha)
    let workflowUrl: string | undefined
    if (canVerify && workflowSource !== undefined) {
      try {
        const source = `${metadata.path} @ ${metadata.head_sha}`
        const dependencies = resolveDependencies(
          workflowSource,
          executionJobs,
          source
        )
        if (dependencies) {
          graph = toPipelineGraph(executionJobs, dependencies, fetchedAt)
          workflowUrl = `https://github.com/${repository}/blob/${metadata.head_sha}/${metadata.path}`
        }
      } catch {
        // Workflow access and parsing are optional. Valid job data remains inspectable.
      }
    }
    return {
      graph,
      fetchedAt,
      status: metadata.status,
      conclusion: metadata.conclusion,
      workflowUrl,
    }
  }

  private async fetchJobs(attemptPath: string, run: number) {
    const jobs: z.infer<typeof githubJobSchema>[] = []
    for (let page = 1; page <= maxJobs / jobPageSize; page++) {
      const response = await this.request(
        `${attemptPath}/jobs?per_page=${jobPageSize}&page=${page}`
      )
      const data = await this.read(response, jobsPageSchema)
      jobs.push(...data.jobs)
      if (data.total_count > maxJobs)
        throw new GitHubError(jobLimitMessage, 422)
      if (!hasNext(response)) {
        if (
          jobs.length < data.total_count ||
          jobs.some((job) => job.run_id !== run)
        )
          throw new GitHubError(
            "GitHub returned incomplete job data. Try refreshing the run.",
            502
          )
        return jobs
      }
    }
    throw new GitHubError(jobLimitMessage, 422)
  }
}
