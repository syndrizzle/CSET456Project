import { Background, ReactFlow } from "@xyflow/react"
import { useTheme } from "next-themes"
import "@xyflow/react/dist/style.css"

import type { PipelineGraph as Graph } from "@/lib/pipeline/model"
import { GraphControls } from "./graph-controls"
import { JobNode, type JobFlowNode } from "./job-node"

const nodeTypes = { job: JobNode }

type PipelineGraphProps = {
  graph: Graph
  selectedId: string
  showDependencies: boolean
  onSelect: (id: string) => void
}

export function PipelineGraph({
  graph,
  selectedId,
  showDependencies,
  onSelect,
}: PipelineGraphProps) {
  const { resolvedTheme } = useTheme()
  const nodes: JobFlowNode[] = graph.nodes.map((node) => ({
    ...node,
    selected: node.id === selectedId,
    ariaLabel: `${node.data.job.name}: ${node.data.state}. Select to inspect.`,
  }))

  return (
    <div
      className="h-96"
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
          onSelect(id)
        }
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={showDependencies ? graph.edges : []}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onSelect(node.id)}
        nodesDraggable={false}
        nodesConnectable={false}
        edgesFocusable={false}
        fitView
        fitViewOptions={{ padding: 0.12 }}
        minZoom={0.2}
        maxZoom={1.5}
        colorMode={resolvedTheme === "dark" ? "dark" : "light"}
      >
        <Background />
        <GraphControls />
      </ReactFlow>
    </div>
  )
}
