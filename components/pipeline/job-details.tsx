import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { buttonVariants } from "@/components/ui/button"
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
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { ScrollArea } from "@/components/ui/scroll-area"
import { durationMs, formatDuration, getState } from "@/lib/pipeline/state"
import type { PipelineNodeData } from "@/lib/pipeline/model"
import { PipelineStatus } from "./pipeline-status"

/** One job: its raw GitHub outcome, timing and each step in order. */
export function JobDetails({
  data,
  now,
}: {
  data: PipelineNodeData
  now: number
}) {
  const { job } = data
  const facts = [
    ["Duration", formatDuration(data.durationMs)],
    ["Status", job.status.replaceAll("_", " ")],
    ["Conclusion", job.conclusion?.replaceAll("_", " ") ?? "—"],
  ]

  return (
    <section
      id="job-details"
      aria-label="Job details"
      tabIndex={-1}
      className="flex min-h-0 min-w-0 flex-col xl:absolute xl:inset-0"
    >
      <Card className="min-h-0 flex-1">
        <CardHeader>
          <CardTitle>
            <h2 aria-live="polite" className="[overflow-wrap:anywhere]">
              {job.name}
            </h2>
          </CardTitle>
          <CardDescription>
            <PipelineStatus state={data.state} />
          </CardDescription>
          {job.logUrl && (
            <CardAction>
              <a
                className={buttonVariants({ size: "sm", variant: "outline" })}
                href={job.logUrl}
                target="_blank"
                rel="noreferrer"
              >
                Logs
                <HugeiconsIcon
                  icon={ArrowUpRight01Icon}
                  aria-hidden="true"
                  data-icon="inline-end"
                />
              </a>
            </CardAction>
          )}
        </CardHeader>
        <CardContent className="flex min-h-0 flex-1 flex-col gap-4">
          <Item variant="muted" size="sm" role="group" aria-label="Job summary">
            {facts.map(([label, value]) => (
              <ItemContent key={label}>
                <ItemDescription>{label}</ItemDescription>
                <ItemTitle>{value}</ItemTitle>
              </ItemContent>
            ))}
          </Item>
          {job.steps.length ? (
            <ScrollArea className="min-h-0 flex-1">
              <ItemGroup aria-label="Steps">
                {job.steps.map((step) => (
                  <Item role="listitem" size="xs" key={step.number}>
                    <ItemMedia>
                      <PipelineStatus state={getState(step)} compact />
                    </ItemMedia>
                    <ItemContent className="min-w-0">
                      <ItemTitle className="max-w-full" title={step.name}>
                        <span className="truncate">{step.name}</span>
                      </ItemTitle>
                    </ItemContent>
                    <ItemActions>
                      <ItemDescription>
                        {formatDuration(durationMs(step, now))}
                      </ItemDescription>
                    </ItemActions>
                  </Item>
                ))}
              </ItemGroup>
            </ScrollArea>
          ) : (
            <CardDescription>No steps reported for this job.</CardDescription>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
