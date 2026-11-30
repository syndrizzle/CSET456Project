import { describe, expect, it, vi } from "vitest"

import { GitHubClient } from "./client"
import { resolveDependencies } from "./dependencies"
import { parseRepository, positiveInteger } from "./repository"

const sha = "a".repeat(40)
const repository = "example/demo"
const repoPath = `/repos/${repository}`
const attemptPath = `${repoPath}/actions/runs/99/attempts/2`
const jobsPath = (page: number) =>
  `${attemptPath}/jobs?per_page=100&page=${page}`
const workflowPath = `${repoPath}/contents/.github/workflows/ci.yml?ref=${sha}`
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
    })
    await expect(client.listRuns(repository, 1)).rejects.toMatchObject({
      status: 404,
      message: expect.stringContaining("current URL"),
    })
    expect(fetch).toHaveBeenCalledTimes(1)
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
      },
      "synthetic-test-credential"
    )
    await expect(client.listRuns(repository, 1)).rejects.toMatchObject({
      status: 404,
    })
    expect(fetch).toHaveBeenCalledTimes(1)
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
      })
      await expect(client.listRuns(repository, 1)).rejects.toMatchObject({
        status: result,
      })
    }
  )

  it("rejects an unexpected response shape", async () => {
    const { client } = mockClient({ [repoPath]: () => Response.json({}) })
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
      new Headers(fetch.mock.calls.at(-1)?.[1]?.headers).get("accept")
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
