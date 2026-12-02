import { describe, expect, it, vi } from "vitest"

import { memoryCache } from "./cache"
import { cacheTtl, GitHubClient } from "./client"
import { resolveDependencies } from "./dependencies"
import { parseRepository, positiveInteger } from "./repository"

const sha = "a".repeat(40)
const repository = "example/demo"
const repoPath = `/repos/${repository}`
const attemptPath = `${repoPath}/actions/runs/99/attempts/2`
const jobsPath = (page: number) =>
  `${attemptPath}/jobs?per_page=100&page=${page}`
const workflowPath = `${repoPath}/contents/.github/workflows/ci.yml?ref=${sha}`
const runsPath = `${repoPath}/actions/runs?per_page=20&page=1`
const emptyRuns = () => Response.json({ workflow_runs: [] })
const workflow =
  "jobs:\n  deploy:\n    needs: [build]\n  build:\n    name: Compile\n"
const publicRepo = {
  full_name: repository,
  private: false,
  visibility: "public",
}
const attempt = {
  id: 99,
  run_attempt: 2,
  status: "completed",
  conclusion: "success",
  event: "push",
  path: ".github/workflows/ci.yml",
  head_sha: sha,
  head_repository: { full_name: repository },
}

function job(id: number, name: string) {
  return {
    id,
    name,
    run_id: 99,
    head_sha: sha,
    status: "completed",
    conclusion: "success",
    started_at: null,
    completed_at: null,
    steps: [],
  }
}

function mockClient(routes: Record<string, () => Response>, token?: string) {
  const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
    const url = new URL(String(input))
    expect(url.origin).toBe("https://api.github.com")
    const route = routes[url.pathname + url.search]
    expect(route, url.pathname + url.search).toBeDefined()
    return route()
  })
  return { client: new GitHubClient({ fetch, token }), fetch }
}

describe("GitHub input", () => {
  it.each(["example/demo", " https://github.com/example/demo.git/ "])(
    "normalizes %s",
    (input) => expect(parseRepository(input)).toBe(repository)
  )

  it.each([
    "https://github.com.example.com/example/demo",
    "https://github.com@example.com/example/demo",
    "https://github.com/example/demo/actions",
    "example/..",
    "example/%2e%2e",
    "example/demo?x=1",
    "example/demo#x",
    "bad--owner/demo",
    `example/${"x".repeat(101)}`,
  ])("rejects %s", (input) => expect(parseRepository(input)).toBeNull())

  it("accepts only safe positive integers", () => {
    expect(positiveInteger("99")).toBe(99)
    for (const input of [null, "0", "-1", "1e2", "9.9", "9007199254740992"])
      expect(positiveInteger(input)).toBeNull()
  })
})

describe("GitHub API", () => {
  it("verifies public visibility and uses GitHub’s next-page relation without following its URL", async () => {
    const { client, fetch } = mockClient({
      [repoPath]: () => Response.json(publicRepo),
      [`${repoPath}/actions/runs?per_page=20&page=2`]: () =>
        Response.json(
          {
            workflow_runs: [
              {
                ...attempt,
                run_number: 5,
                name: "CI",
                display_title: "Add API",
                head_branch: "main",
                created_at: "2026-10-22T10:10:00Z",
                run_started_at: "2026-10-22T10:10:05Z",
                updated_at: "2026-10-22T10:12:00Z",
                status: "completed",
                conclusion: "failure",
              },
            ],
          },
          { headers: { link: '<https://example.com/ignored>; rel="next"' } }
        ),
    })
    expect(
      await client.listRuns("Example/demo".toLowerCase(), 2)
    ).toMatchObject({
      repository,
      page: 2,
      hasMore: true,
      runs: [
        {
          id: 99,
          run_attempt: 2,
          status: "completed",
          conclusion: "failure",
          run_started_at: "2026-10-22T10:10:05Z",
          updated_at: "2026-10-22T10:12:00Z",
        },
      ],
    })
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch.mock.calls[0]?.[1]?.redirect).toBe("manual")
  })

  it("rejects GitHub redirects without sending a follow-up request", async () => {
    const { client, fetch } = mockClient({
      [repoPath]: () =>
        new Response(null, {
          status: 301,
          headers: { location: "https://api.github.com/repos/example/renamed" },
        }),
      [runsPath]: emptyRuns,
    })
    await expect(client.listRuns(repository, 1)).rejects.toMatchObject({
      status: 404,
      message: expect.stringContaining("current URL"),
    })
    expect(fetch.mock.calls.map(([url]) => String(url))).not.toContain(
      "https://api.github.com/repos/example/renamed"
    )
  })

  it("rejects a private repository even with a server credential", async () => {
    const { client, fetch } = mockClient(
      {
        [repoPath]: () =>
          Response.json({
            ...publicRepo,
            private: true,
            visibility: "private",
          }),
        // History fetched in parallel must still be discarded.
        [runsPath]: emptyRuns,
      },
      "synthetic-test-credential"
    )
    await expect(client.listRuns(repository, 1)).rejects.toMatchObject({
      status: 404,
    })
    expect(
      new Headers(fetch.mock.calls[0]?.[1]?.headers).has("authorization")
    ).toBe(true)
  })

  it.each([
    [403, { "x-ratelimit-remaining": "0" }, 429],
    [429, {}, 429],
    [404, {}, 404],
    [503, {}, 502],
  ])(
    "maps upstream HTTP %i to a useful error",
    async (status, headers, result) => {
      const { client } = mockClient({
        [repoPath]: () =>
          new Response(null, {
            status,
            headers: new Headers(Object.entries(headers)),
          }),
        [runsPath]: emptyRuns,
      })
      await expect(client.listRuns(repository, 1)).rejects.toMatchObject({
        status: result,
      })
    }
  )

  it("rejects an unexpected response shape", async () => {
    const { client } = mockClient({
      [repoPath]: () => Response.json({}),
      [runsPath]: emptyRuns,
    })
    await expect(client.listRuns(repository, 1)).rejects.toMatchObject({
      status: 502,
    })
  })

  it("uses exact attempt endpoints and resolves renamed jobs against YAML at the head SHA", async () => {
    const { client, fetch } = mockClient({
      [repoPath]: () => Response.json(publicRepo),
      [attemptPath]: () => Response.json(attempt),
      [jobsPath(1)]: () =>
        Response.json({
          jobs: [job(4, "deploy"), { ...job(7, "Compile"), steps: null }],
          total_count: 2,
        }),
      [workflowPath]: () => new Response(workflow),
    })
    const { graph, workflowUrl, status, conclusion } = await client.listJobs(
      repository,
      99,
      2
    )
    expect(graph.edges).toEqual([{ id: "7->4", source: "7", target: "4" }])
    expect(graph.dependencySource).toBe(`.github/workflows/ci.yml @ ${sha}`)
    expect(workflowUrl).toBe(
      `https://github.com/example/demo/blob/${sha}/.github/workflows/ci.yml`
    )
    expect({ status, conclusion }).toEqual({
      status: "completed",
      conclusion: "success",
    })
    expect(graph.nodes[0].data.job.logUrl).toBe(
      "https://github.com/example/demo/actions/runs/99/job/4"
    )
    expect(
      new Headers(
        fetch.mock.calls.find(([url]) =>
          String(url).includes("/contents/")
        )?.[1]?.headers
      ).get("accept")
    ).toBe("application/vnd.github.raw+json")
  })

  it("reads additional job pages and skips workflow lookup for an ambiguous pull request", async () => {
    const jobs = Array.from({ length: 100 }, (_, i) =>
      job(i + 1, `Job ${i + 1}`)
    )
    const { client, fetch } = mockClient({
      [repoPath]: () => Response.json(publicRepo),
      [attemptPath]: () => Response.json({ ...attempt, event: "pull_request" }),
      [jobsPath(1)]: () =>
        Response.json(
          { jobs, total_count: 101 },
          { headers: { link: '<https://api.github.com/ignored>; rel="next"' } }
        ),
      [jobsPath(2)]: () =>
        Response.json({ jobs: [job(101, "Last")], total_count: 101 }),
    })
    const { graph } = await client.listJobs(repository, 99, 2)
    expect(graph.nodes).toHaveLength(101)
    expect(graph.edges).toEqual([])
    expect(graph.dependencySource).toBeNull()
    expect(fetch).toHaveBeenCalledTimes(4)
  })

  it.each([
    [new Response(null, { status: 404 }), "unavailable"],
    [
      new Response(workflow + "#".repeat(130_000) + "\n" + "#".repeat(20_000)),
      "oversized",
    ],
    [
      new Response(
        "jobs:\n  build:\n    name: Compile\n    needs: deploy\n  deploy:\n    needs: build"
      ),
      "cyclic",
    ],
  ])("keeps jobs inspectable for %s YAML (%s)", async (response) => {
    const { client } = mockClient({
      [repoPath]: () => Response.json(publicRepo),
      [attemptPath]: () => Response.json(attempt),
      [jobsPath(1)]: () =>
        Response.json({
          jobs: [job(4, "deploy"), job(7, "Compile")],
          total_count: 2,
        }),
      [workflowPath]: () => response,
    })
    const { graph } = await client.listJobs(repository, 99, 2)
    expect(graph.nodes).toHaveLength(2)
    expect(graph.edges).toEqual([])
    expect(graph.dependencySource).toBeNull()
  })

  it.each([2, 501])(
    "rejects incomplete or oversized job lists (total_count %s)",
    async (total_count) => {
      const { client } = mockClient({
        [repoPath]: () => Response.json(publicRepo),
        [attemptPath]: () => Response.json(attempt),
        [jobsPath(1)]: () =>
          Response.json({ jobs: [job(4, "deploy")], total_count }),
      })
      await expect(client.listJobs(repository, 99, 2)).rejects.toMatchObject({
        status: total_count > 500 ? 422 : 502,
      })
    }
  )
})

describe("workflow dependency mapping", () => {
  const jobs = [job(4, "deploy"), job(7, "Compile")]
  it.each([
    ["jobs: [not a mapping]"],
    [
      workflow.replace(
        "name: Compile",
        "name: Compile\n    strategy: { matrix: { node: [20] } }"
      ),
    ],
    [
      workflow.replace(
        "name: Compile",
        "name: Compile\n    uses: ./.github/workflows/other.yml"
      ),
    ],
    [workflow.replace("name: Compile", "name: ${{ inputs.name }}")],
    [workflow.replace("name: Compile", "name: deploy")],
    [workflow.replace("[build]", "missing")],
    [
      workflow.replace(
        "name: Compile",
        "name: &name Compile\n    needs: *name"
      ),
    ],
  ])("declines an ambiguous or malformed mapping %s", (source) => {
    expect(resolveDependencies(source, jobs, "test fixture")).toBeUndefined()
  })
})

describe("matrix and reusable workflow mapping", () => {
  const named = (
    id: number,
    name: string,
    conclusion: string | null = "success"
  ) => ({ ...job(id, name), conclusion })
  const yaml = [
    "jobs:",
    "  changes:",
    "    name: Determine changes",
    "  test-linux:",
    "    name: cargo test (linux)",
    "    needs: changes",
    "  test-other:",
    "    name: cargo test (${{ matrix.platform }})",
    "    needs: changes",
    "    strategy: { matrix: { platform: [macos, windows] } }",
    "  node:",
    "    needs: changes",
    "    strategy: { matrix: { version: [20, 22] } }",
    "  review:",
    "    needs: changes",
    "    uses: ./.github/workflows/review.yml",
    "  report:",
    "    needs: [test-linux, test-other, node]",
  ].join("\n")
  const jobs = [
    named(1, "Determine changes"),
    named(2, "cargo test (linux)"),
    named(3, "cargo test (macos)"),
    named(4, "cargo test (windows)"),
    named(5, "node (20)"),
    named(6, "node (22)"),
    named(7, "review", "skipped"),
    named(8, "report"),
  ]

  it("expands matrix jobs and keeps static names exact", () => {
    const result = resolveDependencies(yaml, jobs, "captured fixture")
    expect(result?.needs).toEqual({
      "1": [],
      "2": ["1"],
      "3": ["1"],
      "4": ["1"],
      "5": ["1"],
      "6": ["1"],
      "7": ["1"],
      "8": ["2", "3", "4", "5", "6"],
    })
  })

  it("accepts a skipped matrix job under its unexpanded name", () => {
    const skipped = [
      ...jobs.filter((entry) => ![5, 6].includes(entry.id)),
      named(5, "node", "skipped"),
    ]
    expect(
      resolveDependencies(yaml, skipped, "captured fixture")?.needs["8"]
    ).toEqual(["2", "3", "4", "5"])
  })

  it.each([
    [
      "a reusable workflow that ran",
      jobs.map((entry) => (entry.id === 7 ? named(7, "review / scan") : entry)),
      yaml,
    ],
    [
      "a matrix job named without its values",
      jobs.map((entry) => (entry.id === 5 ? named(5, "node") : entry)),
      yaml,
    ],
    [
      "a definition with no execution job",
      jobs.filter((entry) => ![5, 6].includes(entry.id)),
      yaml,
    ],
    [
      "a job two templates could produce",
      jobs,
      yaml.replace(
        "  report:",
        "  bench:\n    name: cargo test (${{ matrix.kind }})\n    strategy: { matrix: { kind: [a] } }\n  report:"
      ),
    ],
    [
      "a name using non-matrix expressions",
      jobs,
      yaml.replace("${{ matrix.platform }}", "${{ inputs.platform }}"),
    ],
    [
      "a strategy without a matrix",
      jobs,
      yaml.replace(
        "    name: Determine changes",
        "    name: Determine changes\n    strategy: { fail-fast: false }"
      ),
    ],
  ])("declines %s", (_, executions, source) => {
    expect(
      resolveDependencies(source, executions, "captured fixture")
    ).toBeUndefined()
  })
})

describe("GitHub response cache", () => {
  const runsRoutes = {
    [repoPath]: () => Response.json(publicRepo),
    [runsPath]: emptyRuns,
  }

  function cachedClient(routes: Record<string, () => Response>) {
    let now = 0
    const cache = memoryCache(() => now)
    const fetch = vi.fn<typeof globalThis.fetch>(async (input) => {
      const url = new URL(String(input))
      const route = routes[url.pathname + url.search]
      expect(route, url.pathname + url.search).toBeDefined()
      return route()
    })
    return {
      client: new GitHubClient({ fetch, cache }),
      fetch,
      advance: (seconds: number) => (now += seconds * 1000),
    }
  }

  it("serves repeated history from cache until it expires or is bypassed", async () => {
    const { client, fetch, advance } = cachedClient(runsRoutes)
    await client.listRuns(repository, 1)
    expect(fetch).toHaveBeenCalledTimes(2)
    await client.listRuns(repository, 1)
    expect(fetch).toHaveBeenCalledTimes(2)
    await client.listRuns(repository, 1, { fresh: true })
    // A fresh read refetches history but reuses the verified repository.
    expect(fetch).toHaveBeenCalledTimes(3)
    advance(cacheTtl.runs + 1)
    await client.listRuns(repository, 1)
    expect(fetch).toHaveBeenCalledTimes(4)
  })

  it("filters history by status with its own cache entry", async () => {
    const { client, fetch } = cachedClient({
      ...runsRoutes,
      [`${runsPath}&status=failure`]: emptyRuns,
    })
    await client.listRuns(repository, 1)
    await client.listRuns(repository, 1, { status: "failure" })
    await client.listRuns(repository, 1, { status: "failure" })
    expect(
      fetch.mock.calls.map(([url]) => new URL(String(url)).search)
    ).toEqual(expect.arrayContaining(["?per_page=20&page=1&status=failure"]))
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it("keeps completed attempts and only briefly caches active ones", async () => {
    const jobRoutes = (status: string) => ({
      [repoPath]: () => Response.json(publicRepo),
      [attemptPath]: () =>
        Response.json({
          ...attempt,
          status,
          conclusion: status === "completed" ? "success" : null,
          event: "pull_request",
        }),
      [jobsPath(1)]: () =>
        Response.json({ jobs: [job(1, "build")], total_count: 1 }),
    })

    const completed = cachedClient(jobRoutes("completed"))
    await completed.client.listJobs(repository, 99, 2)
    completed.advance(cacheTtl.completedJobs - 60)
    await completed.client.listJobs(repository, 99, 2)
    expect(completed.fetch).toHaveBeenCalledTimes(3)

    const active = cachedClient(jobRoutes("in_progress"))
    await active.client.listJobs(repository, 99, 2)
    await active.client.listJobs(repository, 99, 2)
    expect(active.fetch).toHaveBeenCalledTimes(3)
    active.advance(cacheTtl.activeJobs + 1)
    await active.client.listJobs(repository, 99, 2)
    expect(active.fetch).toHaveBeenCalledTimes(5)
  })

  it("never caches failures", async () => {
    let visibility = "private"
    const { client, fetch } = cachedClient({
      [repoPath]: () =>
        Response.json({
          ...publicRepo,
          visibility,
          private: visibility !== "public",
        }),
      [runsPath]: emptyRuns,
    })
    await expect(client.listRuns(repository, 1)).rejects.toMatchObject({
      status: 404,
    })
    visibility = "public"
    await expect(client.listRuns(repository, 1)).resolves.toMatchObject({
      runs: [],
    })
    expect(fetch).toHaveBeenCalledTimes(4)
  })
})
