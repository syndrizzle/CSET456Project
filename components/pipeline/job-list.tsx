import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { ScrollArea } from "@/components/ui/scroll-area"
import { formatDuration } from "@/lib/pipeline/state"
import type { PipelineGraph } from "@/lib/pipeline/model"
import { moveFocus } from "./list-navigation"
import { PipelineStatus, statuses } from "./pipeline-status"

type JobListProps = {
  nodes: PipelineGraph["nodes"]
  selectedId: string
  onSelect: (id: string) => void
}

/** The same jobs as the graph, ordered for scanning and keyboard selection. */
export function JobList({ nodes, selectedId, onSelect }: JobListProps) {
  return (
    <ScrollArea className="h-[min(60dvh,34rem)] min-h-80">
      <ItemGroup aria-label="Jobs" onKeyDown={moveFocus}>
        {nodes.map(({ id, data }) => (
          <div role="listitem" key={id}>
            <Item
              size="sm"
              variant={selectedId === id ? "muted" : "default"}
              render={
                <button
                  type="button"
                  aria-current={selectedId === id || undefined}
                  onClick={() => onSelect(id)}
                />
              }
            >
              <ItemMedia>
                <PipelineStatus state={data.state} compact />
              </ItemMedia>
              <ItemContent className="min-w-0">
                <ItemTitle className="max-w-full" title={data.job.name}>
                  <span className="truncate">{data.job.name}</span>
                </ItemTitle>
                <ItemDescription>
                  {statuses[data.state].label} · {data.job.steps.length}{" "}
                  {data.job.steps.length === 1 ? "step" : "steps"}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <ItemDescription>
                  {formatDuration(data.durationMs)}
                </ItemDescription>
              </ItemActions>
            </Item>
          </div>
        ))}
      </ItemGroup>
    </ScrollArea>
  )
}
