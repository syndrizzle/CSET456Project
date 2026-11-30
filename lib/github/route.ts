import { getCloudflareContext } from "@opennextjs/cloudflare"

import { GitHubClient, GitHubError } from "./client"

export const jsonHeaders = { "Cache-Control": "no-store" }

export async function githubResponse<T>(
  request: Request,
  load: (client: GitHubClient, params: URLSearchParams) => Promise<T>
) {
  try {
    const { env }: { env: CloudflareEnv & { GITHUB_TOKEN?: string } } =
      getCloudflareContext()
    const client = new GitHubClient({
      signal: request.signal,
      token: env.GITHUB_TOKEN,
    })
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
