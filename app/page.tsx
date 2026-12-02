import type { Metadata } from "next"
import { headers } from "next/headers"

import { PipelineWorkspace } from "@/components/pipeline-workspace"
import {
  initialRun,
  type InitialData,
  type ResolvedData,
} from "@/lib/github/initial"
import { parseLocation } from "@/lib/github/location"
import { serverGitHubClient, settle } from "@/lib/github/route"

export async function generateMetadata({
  searchParams,
}: PageProps<"/">): Promise<Metadata> {
  const { repository } = parseLocation(await searchParams)
  return repository ? { title: repository } : {}
}

// Edge-cached GitHub data usually resolves within a few milliseconds. Waiting
// this long lets it render in the first HTML; slower data streams instead.
const INLINE_WAIT_MS = 120

export default async function Page({ searchParams }: PageProps<"/">) {
  const location = parseLocation(await searchParams)
  let initialData: InitialData | undefined
  let resolved: ResolvedData | undefined
  if (location.repository) {
    const host = (await headers()).get("host")
    const client = serverGitHubClient(`https://${host}`)
    const runs = settle(
      client.listRuns(location.repository, 1, { status: location.status })
    )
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
    const data = initialData
    resolved =
      (await Promise.race([
        Promise.all([data.runs, data.jobs]).then(([runs, jobs]) => ({
          runs,
          jobs,
        })),
        new Promise<undefined>((done) => setTimeout(done, INLINE_WAIT_MS)),
      ])) ?? undefined
  }
  return (
    <PipelineWorkspace
      initial={location}
      resolved={resolved}
      initialData={resolved ? undefined : initialData}
    />
  )
}
