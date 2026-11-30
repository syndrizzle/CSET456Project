import { PipelineWorkspace } from "@/components/pipeline-workspace"
import { parseLocation } from "@/lib/github/location"

export default async function Page({ searchParams }: PageProps<"/">) {
  return <PipelineWorkspace initial={parseLocation(await searchParams)} />
}
