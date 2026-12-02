"use client"

import { Suspense, use, useEffect, useState, type ComponentProps } from "react"
import dynamic from "next/dynamic"

import { AppHeader } from "@/components/app-header"
import { Home } from "@/components/home"
import { useGitHubRuns } from "@/hooks/use-github-runs"
import { WorkspaceShell } from "@/components/pipeline/workspace-feedback"
import type { InitialData, ResolvedData } from "@/lib/github/initial"
import type { WorkspaceLocation } from "@/lib/github/location"

type WorkspaceModule = typeof import("@/components/repository-workspace")

let loaded: WorkspaceModule | undefined
const loadWorkspace = () =>
  import("@/components/repository-workspace").then(
    (module) => (loaded = module)
  )

/** Fetch the workspace code while the user is still choosing a repository. */
export function preloadWorkspace() {
  if (loaded) return
  // After the home page has painted and settled; never competes with it.
  const load = () => void loadWorkspace()
  if ("requestIdleCallback" in window)
    requestIdleCallback(load, { timeout: 1500 })
  else setTimeout(load, 200)
}

// Deep links server-render through next/dynamic, which also preloads the chunk.
const DynamicWorkspace = dynamic(() =>
  import("@/components/repository-workspace").then((module) => {
    loaded = module
    return module.default
  })
)

// Set after the first commit. Until then the client must render exactly what
// the server did, which is the next/dynamic wrapper.
const hydration = { done: false }

function Workspace(props: ComponentProps<WorkspaceModule["default"]>) {
  // A preloaded module renders synchronously, skipping Suspense's reveal delay.
  // The choice is fixed per mount so the workspace never remounts.
  const [Component] = useState(() =>
    hydration.done && loaded ? loaded.default : DynamicWorkspace
  )
  return <Component {...props} />
}

/**
 * Deep links render their first runs and jobs on the server. Cached data is in
 * the first HTML; slower data streams through Suspense, which shows the
 * workspace shell immediately and swaps in content before hydration.
 */
export function PipelineWorkspace({
  initial,
  initialData,
  resolved,
}: {
  initial: WorkspaceLocation
  initialData?: InitialData
  /** Data the server already had, rendered directly in the first HTML. */
  resolved?: ResolvedData
}) {
  if (resolved || !initialData)
    return <App initial={initial} resolved={resolved} />
  return (
    <Suspense fallback={<WorkspaceShell />}>
      <Resolved initial={initial} initialData={initialData} />
    </Suspense>
  )
}

function Resolved({
  initial,
  initialData,
}: {
  initial: WorkspaceLocation
  initialData: InitialData
}) {
  const runs = use(initialData.runs)
  const jobs = use(initialData.jobs)
  return <App initial={initial} resolved={{ runs, jobs }} />
}

function App({
  initial,
  resolved,
}: {
  initial: WorkspaceLocation
  resolved?: ResolvedData
}) {
  const state = useGitHubRuns(initial, resolved)
  useEffect(() => {
    hydration.done = true
  }, [])

  if (!state.query)
    return (
      <div className="flex min-h-dvh flex-col">
        <AppHeader />
        <Home
          onOpen={(repository) => void state.loadRuns(repository)}
          onIntent={preloadWorkspace}
        />
      </div>
    )

  return <Workspace {...state} query={state.query} />
}
