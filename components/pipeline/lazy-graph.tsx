"use client"

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentProps,
} from "react"

import { Skeleton } from "@/components/ui/skeleton"

type GraphModule = typeof import("./pipeline-graph")

let loaded: GraphModule | undefined
const subscribeToNothing = () => () => {}
const loadGraph = () =>
  import("./pipeline-graph").then((module) => (loaded = module))

/**
 * Start downloading React Flow before jobs arrive, so the graph renders as
 * soon as there is something to draw. Safe to call repeatedly.
 */
export function preloadGraph() {
  void loadGraph()
}

/**
 * React Flow is the largest dependency; only workspaces with jobs load it.
 * Once preloaded it renders synchronously, avoiding Suspense's reveal delay.
 */
export function LazyPipelineGraph(
  props: ComponentProps<GraphModule["PipelineGraph"]>
) {
  const [preloaded, setModule] = useState(loaded)
  // The server renders the placeholder, so hydration must too, even when the
  // module has already arrived.
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  )
  const graph = hydrated ? preloaded : undefined
  useEffect(() => {
    if (!preloaded) void loadGraph().then(setModule)
  }, [preloaded])

  if (!graph)
    return (
      <Skeleton aria-hidden="true" className="h-[min(60dvh,34rem)] min-h-80" />
    )
  return <graph.PipelineGraph {...props} />
}
