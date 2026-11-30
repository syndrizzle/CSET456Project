import { useSyncExternalStore } from "react"
import { Background, MarkerType, ReactFlow } from "@xyflow/react"
import { useTheme } from "next-themes"
import "@xyflow/react/dist/style.css"
import "./pipeline-graph.css"

import {
  PIPELINE_COLUMN_GAP,
  PIPELINE_ROW_GAP,
  type PipelineGraph as Graph,
} from "@/lib/pipeline/model"
import { GraphControls } from "./graph-controls"
import { JobNode, type JobFlowNode } from "./job-node"

const nodeTypes = { job: JobNode }
const fitOptions = { padding: 0.15, maxZoom: 1 }
const narrowGraphQuery = "(width < 640px)"

function subscribeToNarrowGraph(onChange: () => void) {
  const screen = window.matchMedia(narrowGraphQuery)
  screen.addEventListener("change", onChange)
  return () => screen.removeEventListener("change", onChange)
}

function isNarrowGraph() {
  return window.matchMedia(narrowGraphQuery).matches
}

const subscribeToHydration = () => () => {}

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
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false
  )
  const vertical = useSyncExternalStore(
    subscribeToNarrowGraph,
    isNarrowGraph,
    () => false
  )
  const edges = showDependencies
    ? graph.edges.map((edge) => ({
        ...edge,
        markerEnd: { type: MarkerType.ArrowClosed },
      }))
    : []
  const incoming = new Set(graph.edges.map((edge) => edge.target))
  const outgoing = new Set(graph.edges.map((edge) => edge.source))
  const nodes: JobFlowNode[] = graph.nodes.map((node, index) => ({
    ...node,
    position: !vertical
      ? node.position
      : graph.edges.length
        ? {
            x: (node.position.y / PIPELINE_ROW_GAP) * PIPELINE_COLUMN_GAP,
            y: (node.position.x / PIPELINE_COLUMN_GAP) * PIPELINE_ROW_GAP,
          }
        : { x: 0, y: index * PIPELINE_ROW_GAP },
    data: {
      ...node.data,
      incoming: incoming.has(node.id),
      outgoing: outgoing.has(node.id),
      showDependencies,
      vertical,
    },
    selected: node.id === selectedId,
    ariaLabel: `${node.data.job.name}, ${node.data.state}${node.id === selectedId ? ", selected" : ""}`,
  }))

  return (
    <div
      className="h-80 2xl:h-96"
      data-pipeline-graph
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
        key={vertical ? "vertical" : "horizontal"}
        nodes={nodes}
        edges={edges}
        defaultMarkerColor={null}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onSelect(node.id)}
        nodesDraggable={false}
        nodesConnectable={false}
        edgesFocusable={false}
        fitView
        fitViewOptions={fitOptions}
        minZoom={0.1}
        maxZoom={1.5}
        zoomOnScroll={false}
        preventScrolling={false}
        colorMode={hydrated && resolvedTheme === "dark" ? "dark" : "light"}
        proOptions={{ hideAttribution: true }}
      >
        <Background />
        <GraphControls selectedId={selectedId} />
      </ReactFlow>
    </div>
  )
}
