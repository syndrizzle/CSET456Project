import { Badge } from "@/components/ui/badge"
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
import type { PipelineGraph } from "@/lib/pipeline/model"
import { formatDuration } from "@/lib/pipeline/state"
import { toTimeline } from "@/lib/pipeline/timeline"
import { moveFocus } from "./list-navigation"
import { PipelineStatus, statuses } from "./pipeline-status"

// Very short jobs still need a visible, hoverable bar.
const MIN_BAR = 1.5

/** Where the time went: every job on one axis from the first start. */
export function JobTimeline({
  nodes,
  now,
  selectedId,
  onSelect,
}: {
  nodes: PipelineGraph["nodes"]
  now: number
  selectedId: string
  onSelect: (id: string) => void
}) {
  const { windowMs, bars } = toTimeline(
    nodes.map(({ id, data }) => ({ id, execution: data.job })),
    now
  )

  return (
    <ScrollArea className="h-[min(60dvh,34rem)] min-h-80">
      <div className="flex justify-between gap-4 px-3 pb-2">
        <ItemDescription>0s</ItemDescription>
        <ItemDescription>
          {windowMs ? formatDuration(windowMs) : "No timing yet"}
        </ItemDescription>
      </div>
      <ItemGroup aria-label="Job timeline" onKeyDown={moveFocus}>
        {nodes.map(({ id, data }, index) => {
          const bar = bars[index]
          const { label } = statuses[data.state]
          return (
            <div role="listitem" key={id}>
              <Item
                size="xs"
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
                <ItemContent className="min-w-0 flex-1 basis-0 sm:w-48 sm:flex-none sm:basis-auto">
                  <ItemTitle className="max-w-full" title={data.job.name}>
                    <span className="truncate">{data.job.name}</span>
                  </ItemTitle>
                </ItemContent>
                <div className="relative h-5 min-w-0 max-sm:order-last max-sm:basis-full sm:flex-1">
                  {bar.start === null || bar.width === null ? (
                    <ItemDescription>
                      {data.state === "skipped" ? "Skipped" : "Not started"}
                    </ItemDescription>
                  ) : (
                    <Badge
                      // Every bar reads clearly; only failures change colour.
                      variant={
                        data.state === "failure" ? "destructive" : "default"
                      }
                      aria-hidden="true"
                      className="absolute inset-y-0"
                      style={{
                        left: `${Math.min(bar.start, 100 - MIN_BAR)}%`,
                        width: `${Math.max(bar.width, MIN_BAR)}%`,
                      }}
                    />
                  )}
                </div>
                <ItemActions className="w-16 justify-end">
                  <ItemDescription>
                    <span className="sr-only">{label}, </span>
                    {formatDuration(bar.durationMs)}
                  </ItemDescription>
                </ItemActions>
              </Item>
            </div>
          )
        })}
      </ItemGroup>
    </ScrollArea>
  )
}
