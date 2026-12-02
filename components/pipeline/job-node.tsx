import { Handle, Position, type Node, type NodeProps } from "@xyflow/react"

import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatDuration } from "@/lib/pipeline/state"
import type { PipelineNodeData } from "@/lib/pipeline/model"
import { PipelineStatus, statuses } from "./pipeline-status"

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
  const duration = formatDuration(data.durationMs)
  return (
    <Card size="sm" className="w-60">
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
        <CardDescription>
          {statuses[data.state].label}
          {data.durationMs !== null && ` · ${duration}`}
        </CardDescription>
        <CardAction>
          <PipelineStatus state={data.state} compact />
        </CardAction>
      </CardHeader>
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
