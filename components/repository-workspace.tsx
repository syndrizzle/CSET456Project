"use client"

import { useEffect, useState } from "react"
import {
  Alert02Icon,
  ArrowUpRight01Icon,
  Github01Icon,
  WorkflowSquare02Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { AppHeader, RillLogo } from "@/components/app-header"
import { JobDetails } from "@/components/pipeline/job-details"
import { preloadGraph } from "@/components/pipeline/lazy-graph"
import { PipelineView } from "@/components/pipeline/pipeline-view"
import { RepositoryForm } from "@/components/pipeline/repository-form"
import {
  RunHistoryCard,
  RunHistorySheet,
  type RunHistoryProps,
} from "@/components/pipeline/run-history"
import { RunOverview } from "@/components/pipeline/run-overview"
import { ThemeToggleWithTooltip } from "@/components/theme-toggle-tooltip"
import {
  PipelineSkeleton,
  RunOverviewSkeleton,
  WorkspaceState,
} from "@/components/pipeline/workspace-feedback"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { prefetchRun, type useGitHubRuns } from "@/hooks/use-github-runs"
import type { PipelineGraph } from "@/lib/pipeline/model"

function SelectedJob({
  graph,
  now,
  workflowUrl,
}: {
  graph: PipelineGraph
  now: number
  workflowUrl?: string
}) {
  const [selectedId, setSelectedId] = useState("")
  const selected =
    graph.nodes.find((node) => node.id === selectedId) ??
    graph.nodes.find((node) => node.data.state === "failure") ??
    graph.nodes[0]

  return (
    <>
      <PipelineView
        graph={graph}
        now={now}
        selectedId={selected?.id ?? ""}
        workflowUrl={workflowUrl}
        onSelect={setSelectedId}
      />
      {selected && (
        <div className="relative min-w-0 duration-200 motion-safe:animate-in motion-safe:fade-in xl:min-h-96 xl:self-stretch">
          <JobDetails data={selected.data} now={now} />
        </div>
      )}
    </>
  )
}

export type WorkspaceProps = ReturnType<typeof useGitHubRuns>

// On deep links this module runs before hydration: start React Flow right away.
// When it is only being preloaded from the home page, wait until it is shown.
if (
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).has("repo")
)
  preloadGraph()

/** The repository view. Loaded on demand so the home page stays small. */
export default function RepositoryWorkspace({
  query,
  history,
  selection,
  jobs,
  loadRuns,
  selectRun,
  reset,
}: WorkspaceProps & { query: NonNullable<WorkspaceProps["query"]> }) {
  const open = (repository: string) => void loadRuns(repository)
  useEffect(preloadGraph, [])

  const repository =
    history.state === "ready" ? history.data.repository : query.repository
  const currentJobs =
    jobs.state === "ready"
      ? jobs.data
      : jobs.state === "idle"
        ? undefined
        : jobs.previous
  const now =
    currentJobs?.fetchedAt ??
    (history.state === "ready" ? history.data.fetchedAt : 0)
  const outcome = currentJobs ?? selection ?? undefined
  const historyProps: RunHistoryProps = {
    repository,
    runs: history.state === "ready" ? history.data.runs : [],
    selection,
    currentOutcome: currentJobs,
    page: query.page,
    hasMore: history.state === "ready" && history.data.hasMore,
    loading: history.state === "loading",
    error: history.state === "error" ? history.message : undefined,
    now,
    filter: query.status,
    onFilter: (filter) => void loadRuns(repository, 1, { filter }),
    onPage: (page) =>
      void loadRuns(repository, page, {
        mode: "replace",
        filter: query.status,
      }),
    onReload: () =>
      void loadRuns(repository, query.page, {
        run: selection?.id,
        mode: "replace",
        fresh: true,
        filter: query.status,
      }),
    onSelect: (run) => {
      if (run.id !== selection?.id || jobs.state === "error")
        void selectRun(repository, run)
    },
    onPrefetch: (run) => prefetchRun(repository, run),
  }
  const search = (
    <RepositoryForm
      key={repository}
      defaultValue={repository}
      loading={history.state === "loading"}
      onSubmit={open}
    />
  )

  return (
    <TooltipProvider>
      <div className="flex min-h-dvh flex-col lg:h-dvh">
        <AppHeader
          theme={<ThemeToggleWithTooltip />}
          start={
            <>
              <div className="lg:hidden">
                <RunHistorySheet {...historyProps} search={search} />
              </div>
              <div className="hidden w-full max-w-80 lg:block">{search}</div>
            </>
          }
          center={<RillLogo onHome={() => reset()} />}
          end={
            <Tooltip>
              <TooltipTrigger
                render={
                  <a
                    className={buttonVariants({
                      variant: "ghost",
                      size: "icon",
                    })}
                    href={`https://github.com/${repository}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${repository} on GitHub`}
                  />
                }
              >
                <HugeiconsIcon icon={Github01Icon} aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent>{repository}</TooltipContent>
            </Tooltip>
          }
        />
        <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[22rem_minmax(0,1fr)]">
          <aside
            aria-label="Run history"
            className="hidden min-h-0 p-3 pt-0 lg:block lg:pr-0"
          >
            <RunHistoryCard {...historyProps} />
          </aside>
          <div className="min-w-0 p-3 pt-0 lg:overflow-y-auto">
            {history.state === "error" ? (
              <WorkspaceState
                icon={Alert02Icon}
                title="This repository could not be opened"
                description={history.message}
              >
                <div className="flex flex-wrap justify-center gap-2">
                  <Button onClick={historyProps.onReload}>Try again</Button>
                  <Button variant="outline" onClick={() => reset()}>
                    Choose another repository
                  </Button>
                </div>
              </WorkspaceState>
            ) : history.state === "ready" && !history.data.runs.length ? (
              <WorkspaceState
                icon={WorkflowSquare02Icon}
                title="No workflow runs yet"
                description={`${repository} has no GitHub Actions runs on this page.`}
              >
                <a
                  className={buttonVariants({ variant: "outline" })}
                  href={`https://github.com/${repository}/actions`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Actions on GitHub
                  <HugeiconsIcon
                    icon={ArrowUpRight01Icon}
                    aria-hidden="true"
                    data-icon="inline-end"
                  />
                </a>
              </WorkspaceState>
            ) : (
              <div
                key={
                  selection
                    ? `${selection.id}/${selection.run_attempt}`
                    : "loading"
                }
                className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-3 xl:grid-cols-[minmax(0,1fr)_24rem]"
              >
                <div className="min-w-0 xl:col-span-2">
                  {selection && outcome ? (
                    <RunOverview
                      repository={repository}
                      run={selection}
                      outcome={outcome}
                      jobCount={currentJobs?.graph.nodes.length}
                      now={now}
                      refreshing={jobs.state === "loading" && !!currentJobs}
                      refreshError={
                        jobs.state === "error" && currentJobs
                          ? jobs.message
                          : undefined
                      }
                      onRefresh={() =>
                        void selectRun(repository, selection, currentJobs)
                      }
                    />
                  ) : (
                    <RunOverviewSkeleton />
                  )}
                </div>
                {currentJobs ? (
                  <SelectedJob
                    graph={currentJobs.graph}
                    now={currentJobs.fetchedAt}
                    workflowUrl={currentJobs.workflowUrl}
                  />
                ) : jobs.state === "error" && selection ? (
                  <WorkspaceState
                    icon={Alert02Icon}
                    title="Jobs could not be loaded"
                    description={jobs.message}
                  >
                    <Button
                      onClick={() => void selectRun(repository, selection)}
                    >
                      Try again
                    </Button>
                  </WorkspaceState>
                ) : (
                  <PipelineSkeleton
                    label={selection ? "Loading jobs" : "Loading workflow runs"}
                  />
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </TooltipProvider>
  )
}
