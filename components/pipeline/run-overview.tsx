import type { ReactNode } from "react"
import {
  ArrowUpRight01Icon,
  GitBranchIcon,
  GitCommitIcon,
  RefreshIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Toggle } from "@/components/ui/toggle"
import { ItemDescription } from "@/components/ui/item"
import type { WorkflowRun } from "@/lib/github/types"
import { getState, type PipelineGraph as Graph } from "@/lib/pipeline/model"
import { PipelineGraph } from "./pipeline-graph"
import { PipelineStatus } from "./pipeline-status"
import { WorkspaceError } from "./workspace-feedback"

type LiveRun = {
  repository: string
  run: WorkflowRun
  status: string
  conclusion: string | null
  workflowUrl?: string
  refreshing?: boolean
  refreshError?: string
  onRefresh: () => void
}

function RunMetadata({ live }: { live: LiveRun }) {
  return (
    <>
      <CardTitle>
        <h2 className="[overflow-wrap:anywhere]">
          {live.run.display_title || live.run.name}
        </h2>
      </CardTitle>
      <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="[overflow-wrap:anywhere]">
          {live.run.name} #{live.run.run_number} · Attempt{" "}
          {live.run.run_attempt}
        </span>
        {live.run.head_branch && (
          <span className="flex min-w-0 items-center gap-1">
            <HugeiconsIcon
              icon={GitBranchIcon}
              aria-hidden="true"
              className="size-4 shrink-0"
            />
            <span className="[overflow-wrap:anywhere]">
              {live.run.head_branch}
            </span>
          </span>
        )}
        <span className="flex items-center gap-1">
          <HugeiconsIcon
            icon={GitCommitIcon}
            aria-hidden="true"
            className="size-4"
          />
          <code title={live.run.head_sha}>{live.run.head_sha.slice(0, 7)}</code>
        </span>
      </CardDescription>
    </>
  )
}

export function RunOverview({
  graph,
  selectedId,
  showDependencies,
  live,
  onSelect,
  onDependencies,
}: {
  graph: Graph
  selectedId: string
  showDependencies: boolean
  live?: LiveRun
  onSelect: (id: string) => void
  onDependencies: (pressed: boolean) => void
}) {
  const count = graph.nodes.length
  let provenance: ReactNode = count
    ? "Dependencies could not be verified."
    : "GitHub has not reported jobs for this attempt."
  if (graph.dependencySource) {
    provenance =
      graph.edges.length && !showDependencies ? (
        "Connections hidden."
      ) : live?.workflowUrl ? (
        <>
          {graph.edges.length ? "Connections from " : "No dependencies in "}
          <a href={live.workflowUrl} target="_blank" rel="noreferrer">
            workflow YAML
          </a>
          .
        </>
      ) : (
        "Connections from the demo dependency map."
      )
  }

  return (
    <Card>
      <CardHeader>
        {live ? (
          <RunMetadata live={live} />
        ) : (
          <>
            <CardTitle>
              <h2>Node application</h2>
            </CardTitle>
            <CardDescription>CI</CardDescription>
          </>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {live && <PipelineStatus state={getState(live)} />}
          <Badge variant="outline">
            {count} {count === 1 ? "job" : "jobs"}
          </Badge>
          {live && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={live.onRefresh}
                disabled={live.refreshing}
              >
                <HugeiconsIcon
                  icon={RefreshIcon}
                  aria-hidden="true"
                  data-icon="inline-start"
                />
                {live.refreshing ? "Refreshing jobs…" : "Refresh jobs"}
              </Button>
              <a
                className={buttonVariants({ variant: "ghost", size: "sm" })}
                href={`https://github.com/${live.repository}/actions/runs/${live.run.id}/attempts/${live.run.run_attempt}`}
                target="_blank"
                rel="noreferrer"
              >
                GitHub run
                <HugeiconsIcon
                  icon={ArrowUpRight01Icon}
                  aria-hidden="true"
                  data-icon="inline-end"
                />
              </a>
            </>
          )}
        </div>
        {live?.refreshError && (
          <WorkspaceError>{live.refreshError}</WorkspaceError>
        )}
      </CardHeader>
      {count > 0 && (
        <CardContent className="min-w-0">
          <PipelineGraph
            graph={graph}
            selectedId={selectedId}
            showDependencies={showDependencies}
            onSelect={onSelect}
          />
        </CardContent>
      )}
      <CardFooter className="flex-wrap justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <ItemDescription>{provenance}</ItemDescription>
          {count > 0 && (
            <ItemDescription>
              <a href="https://reactflow.dev/" target="_blank" rel="noreferrer">
                React Flow
              </a>
            </ItemDescription>
          )}
        </div>
        {graph.edges.length > 0 && (
          <Toggle
            variant="outline"
            pressed={showDependencies}
            onPressedChange={onDependencies}
            aria-label="Show dependencies"
          >
            <HugeiconsIcon icon={GitBranchIcon} aria-hidden="true" />
            Connections
          </Toggle>
        )}
      </CardFooter>
    </Card>
  )
}
