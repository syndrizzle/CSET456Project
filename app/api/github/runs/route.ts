import { GitHubError } from "@/lib/github/client"
import { positiveInteger } from "@/lib/github/repository"
import { githubResponse } from "@/lib/github/route"

export const dynamic = "force-dynamic"

export function GET(request: Request) {
  return githubResponse(request, (client, params) => {
    const page = positiveInteger(params.get("page") ?? "1")
    if (!page) throw new GitHubError("Enter a valid run history page.", 400)
    return client.listRuns(params.get("repository") ?? "", page, {
      fresh: params.has("fresh"),
    })
  })
}
