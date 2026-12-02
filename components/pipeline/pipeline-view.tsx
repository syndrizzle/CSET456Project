"use client"

import { useState, type ReactNode } from "react"
import {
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
import { ItemDescription } from "@/components/ui/item"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { PipelineGraph as Graph, JobState } from "@/lib/pipeline/model"
import { JobList } from "./job-list"
import { JobTimeline } from "./job-timeline"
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
  selectedId,
  workflowUrl,
  onSelect,
}: {
  graph: Graph
  now: number
  selectedId: string
  workflowUrl?: string
  onSelect: (id: string) => void
}) {
  // Without verified connections a large graph is only a grid; the list scans better.
  const [view, setView] = useState<"graph" | "list" | "timeline">(
    !graph.edges.length && graph.nodes.length > 6 ? "list" : "graph"
  )
  const [showDependencies, setShowDependencies] = useState(true)
  const count = graph.nodes.length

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
