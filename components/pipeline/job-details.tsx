import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { Separator } from "@/components/ui/separator"
import {
  durationMs,
  formatDuration,
  getState,
  type PipelineNodeData,
} from "@/lib/pipeline/model"
import { PipelineStatus } from "./pipeline-status"

export function JobDetails({
  data,
  now,
}: {
  data: PipelineNodeData
  now: number
}) {
  return (
    <Card aria-live="polite" aria-atomic="true" aria-label="Job details">
      <CardHeader>
        <CardTitle>
          <h2>{data.job.name}</h2>
        </CardTitle>
        <CardDescription>Steps and timing for this job.</CardDescription>
        <CardAction>
          <PipelineStatus state={data.state} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <ItemGroup aria-label="Job summary">
            <Item role="listitem">
              <ItemContent>
                <ItemTitle>Duration</ItemTitle>
                <ItemDescription>
                  {formatDuration(data.durationMs)}
                </ItemDescription>
              </ItemContent>
              <ItemContent>
                <ItemTitle>Conclusion</ItemTitle>
                <ItemDescription>
                  {data.job.conclusion ?? "Pending"}
                </ItemDescription>
              </ItemContent>
            </Item>
          </ItemGroup>
          <Separator />
          <ItemGroup aria-label="Execution steps">
            {data.job.steps.map((step) => (
              <Item role="listitem" variant="outline" key={step.number}>
                <ItemContent>
                  <ItemTitle>
                    <code>{step.name}</code>
                  </ItemTitle>
                  <ItemDescription>
                    {formatDuration(durationMs(step, now))}
                  </ItemDescription>
                </ItemContent>
                <ItemActions>
                  <PipelineStatus state={getState(step)} />
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        </div>
      </CardContent>
    </Card>
  )
}
