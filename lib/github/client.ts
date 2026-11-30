import { z } from "zod"

import { jobSchema, toPipelineGraph, type Job } from "../pipeline/model"
import { resolveDependencies } from "./dependencies"
import { parseRepository } from "./repository"
import type { RunJobs, RunsPage, WorkflowRun } from "./types"

const origin = "https://api.github.com"
const runPageSize = 20
const jobPageSize = 100
const maxJobs = 500
const jobLimitMessage = `This attempt exceeds the ${maxJobs}-job limit.`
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

  private async publicRepository(input: string) {
    const repository = parseRepository(input)
    if (!repository)
      throw new GitHubError(
        "Enter a public GitHub repository as owner/repo.",
        400
      )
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
    return canonical
  }

  async listRuns(input: string, page: number): Promise<RunsPage> {
    const repository = await this.publicRepository(input)
    const response = await this.request(
      `/repos/${repository}/actions/runs?per_page=${runPageSize}&page=${page}`
    )
    const data = await this.read(response, runsSchema)
    const runs: WorkflowRun[] = data.workflow_runs.map((run) => ({
      ...run,
      name: run.name || "Workflow run",
    }))
    return {
      repository,
      runs,
      page,
      hasMore: hasNext(response),
      fetchedAt: Date.now(),
    }
  }

  async listJobs(
    input: string,
    run: number,
    attempt: number
  ): Promise<RunJobs> {
    const repository = await this.publicRepository(input)
    const attemptPath = `/repos/${repository}/actions/runs/${run}/attempts/${attempt}`
    const [metadata, jobs] = await Promise.all([
      this.request(attemptPath).then((response) =>
        this.read(response, attemptSchema)
      ),
      this.fetchJobs(attemptPath, run),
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
    if (canVerify) {
      try {
        const path = `/repos/${repository}/contents/${metadata.path}?ref=${metadata.head_sha}`
        const response = await this.request(
          path,
          "application/vnd.github.raw+json"
        )
        const source = `${metadata.path} @ ${metadata.head_sha}`
        const dependencies = resolveDependencies(
          await workflowText(response),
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
