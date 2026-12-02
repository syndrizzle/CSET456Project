import type { Metadata } from "next"
import { headers } from "next/headers"

import { PipelineWorkspace } from "@/components/pipeline-workspace"
import { initialRun, type InitialData } from "@/lib/github/initial"
import { parseLocation } from "@/lib/github/location"
import { serverGitHubClient, settle } from "@/lib/github/route"

export async function generateMetadata({
  searchParams,
}: PageProps<"/">): Promise<Metadata> {
  const { repository } = parseLocation(await searchParams)
  return repository ? { title: repository } : {}
}

export default async function Page({ searchParams }: PageProps<"/">) {
  const location = parseLocation(await searchParams)
  let initialData: InitialData | undefined
  if (location.repository) {
    const host = (await headers()).get("host")
    const client = serverGitHubClient(`https://${host}`)
    const runs = settle(client.listRuns(location.repository, 1))
    initialData = {
      runs,
      jobs: runs.then((page) => {
        const run = page.ok && initialRun(page.value, location.run)
        return run
          ? settle(
              client.listJobs(page.value.repository, run.id, run.run_attempt)
            )
          : undefined
      }),
    }
  }
  return <PipelineWorkspace initial={location} initialData={initialData} />
}
