"use client"

import { useMemo, useState, type ReactNode } from "react"
import {
  DashboardSpeed02Icon,
  HierarchySquare02Icon,
  ListViewIcon,
  TimelineIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { PipelineGraph as Graph, JobState } from "@/lib/pipeline/model"
import { buildModel, opportunities, simulate } from "@/lib/pipeline/simulate"
import { JobList } from "./job-list"
import { JobTimeline } from "./job-timeline"
import { WhatIf, type Overrides } from "./what-if"
import { ClientPipelineGraph } from "./client-graph"

const outcomes: Array<[JobState, string]> = [
  ["failure", "failed"],
  ["running", "running"],
  ["queued", "queued"],
  ["waiting", "waiting"],
  ["cancelled", "cancelled"],
  ["skipped", "skipped"],
  ["neutral", "neutral"],
  ["unknown", "unknown"],
  ["success", "succeeded"],
]

function summary(graph: Graph) {
  const counts = new Map<JobState, number>()
  for (const { data } of graph.nodes)
    counts.set(data.state, (counts.get(data.state) ?? 0) + 1)
  return outcomes
    .filter(([state]) => counts.has(state))
    .map(([state, label]) => `${counts.get(state)} ${label}`)
    .join(" · ")
}

/** Jobs for one attempt: dependency graph, scannable list or time axis. */
export function PipelineView({
  graph,
  now,
  run,
  selectedId,
  workflowUrl,
  onSelect,
}: {
  graph: Graph
  now: number
  run: { status: string; attempt: number }
  selectedId: string
  workflowUrl?: string
  onSelect: (id: string) => void
}) {
  // Without verified connections a large graph is only a grid; the list scans better.
  const [view, setView] = useState<"graph" | "list" | "timeline" | "what-if">(
    !graph.edges.length && graph.nodes.length > 6 ? "list" : "graph"
  )
  const [showDependencies, setShowDependencies] = useState(true)
  const [overrides, setOverrides] = useState<Overrides>({})
  const count = graph.nodes.length
  const { status, attempt } = run
  const analysis = useMemo(() => {
    const built = buildModel(graph, { status, attempt })
    if (!built.ok) return built
    return {
      ...built,
      baseline: simulate(built.model),
      ranked: opportunities(built.model),
    }
  }, [graph, status, attempt])
  const simulated = useMemo(
    () => (analysis.ok ? simulate(analysis.model, overrides) : undefined),
    [analysis, overrides]
  )
  // Consecutive critical-path jobs; the graph draws those connections bold.
  const criticalEdges = new Set(
    simulated?.criticalPath
      .slice(1)
      .map((id, index) => `${simulated.criticalPath[index]}->${id}`)
  )

  let provenance: ReactNode =
    "Dependencies could not be verified, so jobs are shown unconnected."
  if (graph.dependencySource)
    provenance = workflowUrl ? (
      <>
        {graph.edges.length
          ? "Connections from the "
          : "No dependencies in the "}
        <a href={workflowUrl} target="_blank" rel="noreferrer">
          workflow file
        </a>{" "}
        at this commit.
      </>
    ) : (
      `Connections from ${graph.dependencySource}.`
    )

  return (
    <Tabs
      value={view}
      onValueChange={(value) => setView(value)}
      className="duration-200 motion-safe:animate-in motion-safe:fade-in"
    >
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Jobs</h2>
          </CardTitle>
          <CardDescription>
            {count
              ? summary(graph)
              : "GitHub has not reported jobs for this attempt yet."}
          </CardDescription>
          {count > 0 && (
            <CardAction>
              <TabsList aria-label="Job view">
                <TabsTrigger value="graph" aria-label="Graph">
                  <HugeiconsIcon
                    icon={HierarchySquare02Icon}
                    aria-hidden="true"
                  />
                  <span className="max-sm:sr-only">Graph</span>
                </TabsTrigger>
                <TabsTrigger value="list" aria-label="List">
                  <HugeiconsIcon icon={ListViewIcon} aria-hidden="true" />
                  <span className="max-sm:sr-only">List</span>
                </TabsTrigger>
                <TabsTrigger value="timeline" aria-label="Timeline">
                  <HugeiconsIcon icon={TimelineIcon} aria-hidden="true" />
                  <span className="max-sm:sr-only">Timeline</span>
                </TabsTrigger>
                <TabsTrigger value="what-if" aria-label="What if">
                  <HugeiconsIcon
                    icon={DashboardSpeed02Icon}
                    aria-hidden="true"
                  />
                  <span className="max-sm:sr-only">What if</span>
                </TabsTrigger>
              </TabsList>
            </CardAction>
          )}
        </CardHeader>
        {count > 0 && (
          <>
            <CardContent className="min-w-0">
              <TabsContent value="graph">
                <ClientPipelineGraph
                  graph={graph}
                  selectedId={selectedId}
                  showDependencies={showDependencies}
                  criticalEdges={criticalEdges}
                  onDependencies={setShowDependencies}
                  onSelect={onSelect}
                />
              </TabsContent>
              <TabsContent value="list">
                <JobList
                  nodes={graph.nodes}
                  selectedId={selectedId}
                  onSelect={onSelect}
                />
              </TabsContent>
              <TabsContent value="what-if">
                {analysis.ok && simulated ? (
                  <WhatIf
                    model={analysis.model}
                    baseline={analysis.baseline}
                    simulated={simulated}
                    ranked={analysis.ranked}
                    overrides={overrides}
                    selectedId={selectedId}
                    onOverrides={setOverrides}
                    onSelect={onSelect}
                  />
                ) : (
                  <Item variant="muted">
                    <ItemContent>
                      <ItemTitle>
                        The what-if simulator is not available
                      </ItemTitle>
                      <ItemDescription>
                        {!analysis.ok && analysis.reason}
                      </ItemDescription>
                    </ItemContent>
                  </Item>
                )}
              </TabsContent>
              <TabsContent value="timeline">
                <JobTimeline
                  nodes={graph.nodes}
                  now={now}
                  selectedId={selectedId}
                  onSelect={onSelect}
                />
              </TabsContent>
            </CardContent>
            <CardFooter className="flex-wrap justify-between gap-x-4 gap-y-1">
              <ItemDescription>{provenance}</ItemDescription>
              <ItemDescription>
                <a
                  href="https://reactflow.dev/"
                  target="_blank"
                  rel="noreferrer"
                >
                  React Flow
                </a>
              </ItemDescription>
            </CardFooter>
          </>
        )}
      </Card>
    </Tabs>
  )
}
