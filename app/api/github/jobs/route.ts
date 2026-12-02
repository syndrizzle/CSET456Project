import { GitHubError } from "@/lib/github/client"
import { positiveInteger } from "@/lib/github/repository"
import { githubResponse } from "@/lib/github/route"

export const dynamic = "force-dynamic"

export function GET(request: Request) {
  return githubResponse(request, (client, params) => {
    const run = positiveInteger(params.get("run"))
    const attempt = positiveInteger(params.get("attempt"))
    if (!run || !attempt)
      throw new GitHubError("Select a valid workflow run attempt.", 400)
    return client.listJobs(params.get("repository") ?? "", run, attempt, {
      fresh: params.has("fresh"),
    })
  })
}
