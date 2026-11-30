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

export type JobFlowNode = Node<
  PipelineNodeData & {
    incoming: boolean
    outgoing: boolean
    showDependencies: boolean
    vertical: boolean
  },
  "job"
>

export function JobNode({ data }: NodeProps<JobFlowNode>) {
  return (
    <Card size="sm" className="w-56">
      {data.incoming && (
        <Handle
          type="target"
          position={data.vertical ? Position.Top : Position.Left}
          isConnectable={false}
          className={data.showDependencies ? undefined : "invisible"}
        />
      )}
      <CardHeader>
        <CardTitle
          title={data.job.name}
          className="line-clamp-2 [overflow-wrap:anywhere]"
        >
          {data.job.name}
        </CardTitle>
        <CardDescription>{formatDuration(data.durationMs)}</CardDescription>
      </CardHeader>
      <CardContent>
        <PipelineStatus state={data.state} />
      </CardContent>
      {data.outgoing && (
        <Handle
          type="source"
          position={data.vertical ? Position.Bottom : Position.Right}
          isConnectable={false}
          className={data.showDependencies ? undefined : "invisible"}
        />
      )}
    </Card>
  )
}
