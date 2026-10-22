"use client"

import { useState } from "react"
import { useTheme } from "next-themes"
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { Button } from "@/components/ui/button"
import { fixtureGraph, type Scenario } from "@/lib/pipeline/fixtures"
import {
  durationMs,
  formatDuration,
  getState,
  type JobState,
  type PipelineNodeData,
} from "@/lib/pipeline/model"
import { cn } from "@/lib/utils"

const stateStyles: Record<JobState, string> = {
  success: "bg-emerald-600/10 text-emerald-800 dark:text-emerald-300",
  failure: "bg-destructive/10 text-destructive",
  running: "bg-blue-600/10 text-blue-800 dark:text-blue-300",
  skipped: "bg-muted text-muted-foreground",
  queued: "bg-amber-600/10 text-amber-800 dark:text-amber-300",
  waiting: "bg-amber-600/10 text-amber-800 dark:text-amber-300",
  cancelled: "bg-muted text-muted-foreground",
  neutral: "bg-muted text-muted-foreground",
  unknown: "bg-muted text-muted-foreground",
}

function StateLabel({ state }: { state: JobState }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium capitalize",
        stateStyles[state]
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {state}
    </span>
  )
}

function JobNode({ data, selected }: NodeProps<Node<PipelineNodeData, "job">>) {
  return (
    <div
      className={cn(
        "w-56 rounded-xl border bg-card p-4 text-card-foreground shadow-sm",
        selected && "border-primary ring-2 ring-primary/15"
      )}
    >
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <div className="mb-3 flex items-center justify-between gap-3">
        <StateLabel state={data.state} />
        <span className="font-mono text-xs text-muted-foreground">
          {formatDuration(data.durationMs)}
        </span>
      </div>
      <div className="text-sm font-semibold">{data.job.name}</div>
      <div className="mt-1 text-xs text-muted-foreground">
        Select to inspect steps
      </div>
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </div>
  )
}

const nodeTypes = { job: JobNode }
const scenarios: Array<{ value: Scenario; label: string }> = [
  { value: "failure", label: "Failed run" },
  { value: "success", label: "Successful run" },
  { value: "running", label: "Active run" },
]

export function PipelineWorkspace() {
  const [scenario, setScenario] = useState<Scenario>("failure")
  const [selectedId, setSelectedId] = useState("2")
  const [showDependencies, setShowDependencies] = useState(true)
  const { resolvedTheme, setTheme } = useTheme()
  const graph = fixtureGraph(scenario)
  const selected = graph.nodes.find((node) => node.id === selectedId)!
  const nodes: Node<PipelineNodeData, "job">[] = graph.nodes.map((node) => ({
    ...node,
    selected: node.id === selectedId,
    ariaLabel: `${node.data.job.name}: ${node.data.state}. Select to inspect.`,
  }))

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-primary font-mono text-xs font-semibold text-primary-foreground">
              PL
            </span>
            <span className="text-base font-semibold tracking-tight">
              PipeLens
            </span>
            <span className="hidden border-l pl-3 text-xs text-muted-foreground sm:inline">
              Pipeline execution visualizer
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
          >
            Toggle theme
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl space-y-6 px-5 py-8 sm:px-8 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 font-mono text-xs tracking-wider text-muted-foreground uppercase">
              Foundation / 01
            </p>
            <h1 className="font-heading text-3xl tracking-tight sm:text-4xl">
              Pipeline workspace
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Follow the jobs. Find the failure. Understand the next step.
            </p>
          </div>
          <span className="rounded-full border px-3 py-1.5 text-xs font-medium">
            Demo fixtures · GitHub not connected
          </span>
        </div>
        <section
          aria-labelledby="graph-heading"
          className="overflow-hidden rounded-2xl border"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4">
            <div>
              <h2 id="graph-heading" className="font-semibold">
                Node application · CI
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Synthetic execution data for the first development milestone.
              </p>
            </div>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Demo scenario"
            >
              {scenarios.map(({ value, label }) => (
                <Button
                  key={value}
                  size="sm"
                  variant={scenario === value ? "default" : "ghost"}
                  aria-pressed={scenario === value}
                  onClick={() => setScenario(value)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
          <div
            className="pipeline-canvas h-[360px] sm:h-[400px]"
            role="region"
            aria-label="Interactive pipeline graph"
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return
              if (!(event.target instanceof Element)) return
              const id = event.target
                .closest(".react-flow__node")
                ?.getAttribute("data-id")
              if (id && graph.nodes.some((node) => node.id === id)) {
                event.preventDefault()
                setSelectedId(id)
              }
            }}
          >
            <ReactFlow
              nodes={nodes}
              edges={showDependencies ? graph.edges : []}
              nodeTypes={nodeTypes}
              onNodeClick={(_, node) => setSelectedId(node.id)}
              nodesDraggable={false}
              nodesConnectable={false}
              edgesFocusable={false}
              fitView
              fitViewOptions={{ padding: 0.12 }}
              minZoom={0.2}
              maxZoom={1.5}
              colorMode={resolvedTheme === "dark" ? "dark" : "light"}
            >
              <Background gap={20} size={1} />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/30 px-5 py-3">
            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
              {showDependencies
                ? "Connections come from an explicit fixture map. Build and tests run in parallel."
                : "Dependencies unavailable. Jobs are shown without connections; API response order does not define a pipeline."}
            </p>
            <Button
              variant="outline"
              size="xs"
              aria-pressed={!showDependencies}
              onClick={() => setShowDependencies(!showDependencies)}
            >
              {showDependencies ? "Hide dependency map" : "Restore fixture map"}
            </Button>
          </div>
        </section>
        <section
          className="grid gap-6 lg:grid-cols-[1fr_1.4fr]"
          aria-label="Job inspection"
        >
          <div className="rounded-2xl border p-5">
            <h2 className="font-semibold">
              Jobs{" "}
              <span className="ml-1 font-mono text-xs font-normal text-muted-foreground">
                05
              </span>
            </h2>
            <p className="mt-1 mb-4 text-xs text-muted-foreground">
              Select a node or choose a job below.
            </p>
            <div className="space-y-1" role="group" aria-label="Select job">
              {graph.nodes.map((node) => (
                <Button
                  key={node.id}
                  variant={selectedId === node.id ? "secondary" : "ghost"}
                  className="h-auto w-full justify-between gap-3 rounded-lg px-3 py-2.5"
                  aria-pressed={selectedId === node.id}
                  onClick={() => setSelectedId(node.id)}
                >
                  <span className="text-left">{node.data.job.name}</span>
                  <StateLabel state={node.data.state} />
                </Button>
              ))}
            </div>
          </div>
          <div
            className="rounded-2xl border p-5"
            aria-live="polite"
            aria-atomic="true"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="mb-1 font-mono text-xs text-muted-foreground">
                  JOB / {selectedId.padStart(2, "0")}
                </p>
                <h2 className="text-lg font-semibold">
                  {selected.data.job.name}
                </h2>
              </div>
              <StateLabel state={selected.data.state} />
            </div>
            <dl className="my-5 grid grid-cols-2 gap-4 border-y py-4 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Duration</dt>
                <dd className="mt-1 font-mono">
                  {formatDuration(selected.data.durationMs)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  GitHub conclusion
                </dt>
                <dd className="mt-1 font-mono">
                  {selected.data.job.conclusion ?? "Pending"}
                </dd>
              </div>
            </dl>
            <h3 className="mb-3 text-xs font-medium text-muted-foreground">
              Execution steps
            </h3>
            <ol className="space-y-3">
              {selected.data.job.steps.map((step) => (
                <li
                  key={step.number}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/40 p-3"
                >
                  <code className="min-w-0 text-xs break-all">{step.name}</code>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatDuration(
                        durationMs(step, Date.parse("2026-10-22T10:01:18Z"))
                      )}
                    </span>
                    <StateLabel state={getState(step)} />
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
              {selected.data.state === "failure"
                ? "This fixture contains a failed test. Live logs and GitHub execution links will be added with repository integration."
                : selected.data.state === "skipped"
                  ? "This job is marked skipped. The conclusion alone does not establish why it was skipped."
                  : "This is a fixed demonstration snapshot. No real workflow is being executed or monitored."}
            </p>
          </div>
        </section>
        <footer className="flex flex-wrap justify-between gap-2 border-t pt-5 text-xs text-muted-foreground">
          <p>Built for CSET456 · A small, verifiable foundation.</p>
          <p>Next milestone: real GitHub runs and step details.</p>
        </footer>
      </main>
    </div>
  )
}
