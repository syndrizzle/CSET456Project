import { Handle, Position, type Node, type NodeProps } from "@xyflow/react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatDuration, type PipelineNodeData } from "@/lib/pipeline/model"
import { PipelineStatus } from "./pipeline-status"

export type JobFlowNode = Node<PipelineNodeData, "job">

export function JobNode({ data, selected }: NodeProps<JobFlowNode>) {
  return (
    <Card size="sm" className="w-56">
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <CardHeader>
        <CardTitle>{data.job.name}</CardTitle>
        <CardDescription>
          {formatDuration(data.durationMs)} ·{" "}
          {selected ? "Selected job" : "Select job"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <PipelineStatus state={data.state} />
      </CardContent>
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </Card>
  )
}
