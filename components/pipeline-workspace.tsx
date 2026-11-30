"use client"

import { useState } from "react"

import { AppHeader } from "@/components/app-header"
import { JobDetails } from "@/components/pipeline/job-details"
import { JobList } from "@/components/pipeline/job-list"
import { RepositorySearch } from "@/components/pipeline/repository-search"
import { DemoHistory, RunHistory } from "@/components/pipeline/run-history"
import { RunOverview } from "@/components/pipeline/run-overview"
import {
  PipelineMessage,
  WorkspaceError,
} from "@/components/pipeline/workspace-feedback"
import { Button } from "@/components/ui/button"
import { CardDescription } from "@/components/ui/card"
import { useGitHubRuns } from "@/hooks/use-github-runs"
import {
  fixtureGraph,
  FIXTURE_NOW,
  type Scenario,
} from "@/lib/pipeline/fixtures"
import type { PipelineGraph } from "@/lib/pipeline/model"

function InspectedRun({
  graph,
  now,
  live,
}: {
  graph: PipelineGraph
  now: number
  live?: React.ComponentProps<typeof RunOverview>["live"]
}) {
  const [selectedId, setSelectedId] = useState("")
  const [showDependencies, setShowDependencies] = useState(true)
  const selected =
    graph.nodes.find((node) => node.id === selectedId) ??
    graph.nodes.find((node) => node.data.state === "failure") ??
    graph.nodes[0]

  return (
    <div className="grid min-w-0 gap-4">
      <RunOverview
        graph={graph}
        selectedId={selected?.id ?? ""}
        showDependencies={showDependencies}
        live={live}
        onSelect={setSelectedId}
        onDependencies={setShowDependencies}
      />
      {selected && (
        <div className="grid min-w-0 items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
          <JobList
            nodes={graph.nodes}
            selectedId={selected.id}
            onSelect={setSelectedId}
          />
          <JobDetails data={selected.data} now={now} />
        </div>
      )}
    </div>
  )
}

export function PipelineWorkspace() {
  const [scenario, setScenario] = useState<Scenario>("failure")
  const { query, history, selection, jobs, loadRuns, selectRun, showDemo } =
    useGitHubRuns()
  const repository =
    history.state === "ready" ? history.data.repository : query?.repository
  const currentJobs =
    jobs.state === "ready"
      ? jobs.data
      : jobs.state === "idle"
        ? undefined
        : jobs.previous
  const selectedRun = selection && repository ? { selection, repository } : null

  return (
    <>
      <AppHeader />
      <main className="mx-auto grid max-w-[96rem] gap-4 p-4 md:gap-6 md:p-6">
        <RepositorySearch
          repository={repository}
          loading={history.state === "loading"}
          onSearch={(value) => void loadRuns(value)}
          onDemo={showDemo}
        />
        <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)]">
          {query ? (
            <RunHistory
              runs={history.state === "ready" ? history.data.runs : []}
              selection={selection}
              currentOutcome={currentJobs}
              page={query.page}
              hasMore={history.state === "ready" && history.data.hasMore}
              loading={history.state === "loading"}
              onPage={(page) =>
                void loadRuns(repository ?? query.repository, page)
              }
              onSelect={(run) => {
                if (
                  repository &&
                  (run.id !== selection?.id || jobs.state === "error")
                )
                  void selectRun(repository, run)
              }}
            >
              {history.state === "loading" && (
                <CardDescription role="status">
                  Loading workflow runs…
                </CardDescription>
              )}
              {history.state === "error" && (
                <div className="grid gap-3">
                  <WorkspaceError>{history.message}</WorkspaceError>
                  <div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void loadRuns(query.repository, query.page)
                      }
                    >
                      Retry runs
                    </Button>
                  </div>
                </div>
              )}
              {history.state === "ready" && !history.data.runs.length && (
                <CardDescription>
                  No workflow runs on this page.
                </CardDescription>
              )}
            </RunHistory>
          ) : (
            <DemoHistory scenario={scenario} onScenario={setScenario} />
          )}

          {query ? (
            <div className="grid min-w-0 gap-4">
              {selectedRun && currentJobs && (
                <InspectedRun
                  key={`${selectedRun.repository}/${selectedRun.selection.id}/${selectedRun.selection.run_attempt}`}
                  graph={currentJobs.graph}
                  now={currentJobs.fetchedAt}
                  live={{
                    repository: selectedRun.repository,
                    run: selectedRun.selection,
                    status: currentJobs.status,
                    conclusion: currentJobs.conclusion,
                    workflowUrl: currentJobs.workflowUrl,
                    refreshing: jobs.state === "loading",
                    refreshError:
                      jobs.state === "error" ? jobs.message : undefined,
                    onRefresh: () =>
                      void selectRun(
                        selectedRun.repository,
                        selectedRun.selection,
                        currentJobs
                      ),
                  }}
                />
              )}
              {jobs.state === "loading" && !currentJobs && (
                <PipelineMessage loading>
                  <CardDescription role="status">Loading jobs…</CardDescription>
                </PipelineMessage>
              )}
              {jobs.state === "error" && !currentJobs && (
                <PipelineMessage>
                  <WorkspaceError>{jobs.message}</WorkspaceError>
                  {selectedRun && (
                    <div>
                      <Button
                        variant="outline"
                        onClick={() =>
                          void selectRun(
                            selectedRun.repository,
                            selectedRun.selection
                          )
                        }
                      >
                        Retry jobs
                      </Button>
                    </div>
                  )}
                </PipelineMessage>
              )}
              {jobs.state === "idle" && (
                <PipelineMessage loading={history.state === "loading"}>
                  <CardDescription>
                    {history.state === "ready"
                      ? "No run to inspect."
                      : history.state === "loading"
                        ? "Loading run history…"
                        : "Load runs to open a pipeline."}
                  </CardDescription>
                </PipelineMessage>
              )}
            </div>
          ) : (
            <InspectedRun
              key={scenario}
              graph={fixtureGraph(scenario)}
              now={FIXTURE_NOW}
            />
          )}
        </div>
      </main>
    </>
  )
}
