import { getCloudflareContext } from "@opennextjs/cloudflare"

import { workersCache } from "./cache"
import { GitHubClient, GitHubError } from "./client"
import type { Settled } from "./initial"

export const jsonHeaders = { "Cache-Control": "no-store" }

/** Server-side client sharing the Worker's credential and response cache. */
export function serverGitHubClient(origin: string, signal?: AbortSignal) {
  const { env, ctx } = getCloudflareContext() as {
    env: CloudflareEnv & { GITHUB_TOKEN?: string }
    ctx: { waitUntil(promise: Promise<unknown>): void }
  }
  return new GitHubClient({
    signal,
    token: env.GITHUB_TOKEN,
    cache: workersCache(origin, (promise) => ctx.waitUntil(promise)),
  })
}

/** Resolve to a serialisable result: user-facing GitHub errors, nothing else. */
export function settle<T>(promise: Promise<T>): Promise<Settled<T>> {
  return promise.then(
    (value) => ({ ok: true, value }),
    (error: unknown) => ({
      ok: false,
      message:
        error instanceof GitHubError
          ? error.message
          : "rill could not load GitHub data. Try again.",
    })
  )
}

export async function githubResponse<T>(
  request: Request,
  load: (client: GitHubClient, params: URLSearchParams) => Promise<T>
) {
  try {
    const client = serverGitHubClient(
      new URL(request.url).origin,
      request.signal
    )
    const data = await load(client, new URL(request.url).searchParams)
    return Response.json(data, { headers: jsonHeaders })
  } catch (error) {
    const known = error instanceof GitHubError
    return Response.json(
      {
        error: known
          ? error.message
          : "rill could not load GitHub data. Try again.",
      },
      { status: known ? error.status : 500, headers: jsonHeaders }
    )
  }
}
