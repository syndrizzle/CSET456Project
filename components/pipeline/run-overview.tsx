import type { ReactNode } from "react"
import {
  ArrowUpRight01Icon,
  Calendar03Icon,
  FlashIcon,
  GitBranchIcon,
  GitCommitIcon,
  RefreshIcon,
  StopWatchIcon,
  WorkflowSquare02Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import {
  formatRelativeTime,
  formatTimestamp,
  runDurationMs,
} from "@/lib/format"
import type { WorkflowRun } from "@/lib/github/types"
import { formatDuration, getState } from "@/lib/pipeline/state"
import { PipelineStatus } from "./pipeline-status"
import { WorkspaceError } from "./workspace-feedback"

function Meta({
  icon,
  label,
  children,
}: {
  icon: Parameters<typeof HugeiconsIcon>[0]["icon"]
  label: string
  children: ReactNode
}) {
  return (
    <span className="flex min-w-0 items-center gap-1.5" title={label}>
      <HugeiconsIcon
        icon={icon}
        aria-hidden="true"
        className="size-4 shrink-0"
      />
      <span className="sr-only">{label}: </span>
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </span>
  )
}

/** The selected run: what it is, how it ended and where to go next. */
export function RunOverview({
  repository,
  run,
  outcome,
  jobCount,
  now,
  refreshing,
  refreshError,
  onRefresh,
}: {
  repository: string
  run: WorkflowRun
  outcome: Pick<WorkflowRun, "status" | "conclusion">
  jobCount?: number
  now: number
  refreshing: boolean
  refreshError?: string
  onRefresh: () => void
}) {
  // A run that finished after the list loaded has a stale `updated_at`.
  const duration =
    outcome.status === run.status || outcome.status === "in_progress"
      ? runDurationMs({ ...run, status: outcome.status }, now)
      : null
  const age = formatRelativeTime(run.created_at, now)
  const runUrl = `https://github.com/${repository}/actions/runs/${run.id}/attempts/${run.run_attempt}`

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <PipelineStatus state={getState(outcome)} />
          {jobCount !== undefined && (
            <Badge variant="outline">
              {jobCount} {jobCount === 1 ? "job" : "jobs"}
            </Badge>
          )}
          {duration !== null && (
            <Badge variant="outline" title="Run duration">
              <HugeiconsIcon icon={StopWatchIcon} aria-hidden="true" />
              {formatDuration(duration)}
            </Badge>
          )}
        </div>
        <CardTitle>
          <h1 className="[overflow-wrap:anywhere]">
            {run.display_title || run.name}
          </h1>
        </CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <Meta icon={WorkflowSquare02Icon} label="Workflow">
            {run.name} #{run.run_number}
            {run.run_attempt > 1 && ` · attempt ${run.run_attempt}`}
          </Meta>
          {run.head_branch && (
            <Meta icon={GitBranchIcon} label="Branch">
              {run.head_branch}
            </Meta>
          )}
          <Meta icon={GitCommitIcon} label="Commit">
            <a
              href={`https://github.com/${repository}/commit/${run.head_sha}`}
              target="_blank"
              rel="noreferrer"
              title={run.head_sha}
            >
              <code>{run.head_sha.slice(0, 7)}</code>
            </a>
          </Meta>
          <Meta icon={FlashIcon} label="Event">
            {run.event.replaceAll("_", " ")}
          </Meta>
          {age && (
            <Meta icon={Calendar03Icon} label="Created">
              <time
                dateTime={run.created_at}
                title={formatTimestamp(run.created_at) ?? undefined}
                suppressHydrationWarning
              >
                {age}
              </time>
            </Meta>
          )}
        </CardDescription>
        <CardAction className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Refresh jobs"
          >
            {refreshing ? (
              <Spinner
                data-icon="inline-start"
                aria-hidden="true"
                role="presentation"
              />
            ) : (
              <HugeiconsIcon
                icon={RefreshIcon}
                aria-hidden="true"
                data-icon="inline-start"
              />
            )}
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <a
            className={buttonVariants({ variant: "outline", size: "sm" })}
            href={runUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Open run on GitHub"
          >
            <span className="hidden sm:inline">GitHub</span>
            <HugeiconsIcon
              icon={ArrowUpRight01Icon}
              aria-hidden="true"
              data-icon="inline-end"
            />
          </a>
        </CardAction>
      </CardHeader>
      {refreshError && (
        <CardContent>
          <WorkspaceError>{refreshError}</WorkspaceError>
        </CardContent>
      )}
    </Card>
  )
}
