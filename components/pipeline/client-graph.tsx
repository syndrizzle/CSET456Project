"use client"

import { useSyncExternalStore, type ComponentProps } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { PipelineGraph } from "./pipeline-graph"

const subscribeToNothing = () => () => {}

/**
 * React Flow ships with the workspace chunk, which the home page only loads
 * when idle, so deep links fetch it in the first wave. The graph needs the
 * browser to measure nodes: the server and hydration render a placeholder.
 */
export function ClientPipelineGraph(
  props: ComponentProps<typeof PipelineGraph>
) {
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  )
  if (!hydrated)
    return (
      <Skeleton aria-hidden="true" className="h-[min(60dvh,34rem)] min-h-80" />
    )
  return <PipelineGraph {...props} />
}
