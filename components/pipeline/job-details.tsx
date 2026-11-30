import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { buttonVariants } from "@/components/ui/button"
import {
  Card,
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
  const { job } = data

  return (
    <section
      id="job-details"
      aria-label="Job details"
      tabIndex={-1}
      className="min-w-0"
    >
      <Card>
        <CardHeader>
          <CardTitle>
            <h2 aria-live="polite" className="[overflow-wrap:anywhere]">
              {job.name}
            </h2>
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <PipelineStatus state={data.state} />
            {job.logUrl && (
              <a
                className={buttonVariants({ size: "sm", variant: "outline" })}
                href={job.logUrl}
                target="_blank"
                rel="noreferrer"
              >
                GitHub logs
                <HugeiconsIcon
                  icon={ArrowUpRight01Icon}
                  aria-hidden="true"
                  data-icon="inline-end"
                />
              </a>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <ItemGroup aria-label="Job summary">
              <Item role="listitem" variant="muted" size="sm">
                <ItemContent>
                  <ItemTitle>Duration</ItemTitle>
                  <ItemDescription>
                    {formatDuration(data.durationMs)}
                  </ItemDescription>
                </ItemContent>
                <ItemContent>
                  <ItemTitle>Status</ItemTitle>
                  <ItemDescription>{job.status}</ItemDescription>
                </ItemContent>
                <ItemContent>
                  <ItemTitle>Conclusion</ItemTitle>
                  <ItemDescription>{job.conclusion ?? "—"}</ItemDescription>
                </ItemContent>
              </Item>
            </ItemGroup>
            <Separator />
            <CardTitle>
              <h3>Steps</h3>
            </CardTitle>
            {job.steps.length ? (
              <ItemGroup
                aria-label="Execution steps"
                className="max-h-96 overflow-y-auto"
              >
                {job.steps.map((step) => (
                  <Item
                    role="listitem"
                    variant="outline"
                    size="xs"
                    key={step.number}
                  >
                    <ItemContent className="min-w-0">
                      <ItemTitle className="[overflow-wrap:anywhere]">
                        {step.name}
                      </ItemTitle>
                      <ItemDescription>
                        {step.number} · {formatDuration(durationMs(step, now))}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <PipelineStatus state={getState(step)} />
                    </ItemActions>
                  </Item>
                ))}
              </ItemGroup>
            ) : (
              <CardDescription>No steps reported for this job.</CardDescription>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
