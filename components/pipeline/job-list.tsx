import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { formatDuration, type PipelineGraph } from "@/lib/pipeline/model"
import { PipelineStatus } from "./pipeline-status"

type JobListProps = {
  nodes: PipelineGraph["nodes"]
  selectedId: string
  onSelect: (id: string) => void
}

export function JobList({ nodes, selectedId, onSelect }: JobListProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>
            <h2>Jobs</h2>
          </CardTitle>
          <a
            className={buttonVariants({
              size: "sm",
              variant: "outline",
              className: "md:hidden",
            })}
            href="#job-details"
          >
            Job details
          </a>
        </div>
      </CardHeader>
      <CardContent>
        <ItemGroup
          aria-label="Select job"
          className="max-h-56 overflow-y-auto p-1"
        >
          {nodes.map(({ id, data }) => (
            <div role="listitem" key={id}>
              <Item
                size="xs"
                variant={selectedId === id ? "muted" : "default"}
                render={
                  <button
                    type="button"
                    aria-pressed={selectedId === id}
                    onClick={() => onSelect(id)}
                  />
                }
              >
                <ItemContent className="min-w-0">
                  <ItemTitle className="text-left [overflow-wrap:anywhere]">
                    {data.job.name}
                  </ItemTitle>
                  <ItemDescription>
                    {formatDuration(data.durationMs)}
                  </ItemDescription>
                </ItemContent>
                <ItemActions>
                  <PipelineStatus state={data.state} />
                </ItemActions>
              </Item>
            </div>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  )
}
