"use client"

import { useRef, useState, type ReactNode } from "react"
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  RefreshIcon,
  SidebarLeftIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { formatRelativeTime, formatTimestamp } from "@/lib/format"
import {
  parseRunFilter,
  runFilters,
  type RunFilter,
} from "@/lib/github/run-filter"
import type { WorkflowRun } from "@/lib/github/types"
import { getState } from "@/lib/pipeline/state"
import { moveFocus } from "./list-navigation"
import { PipelineStatus } from "./pipeline-status"

export type RunHistoryProps = {
  repository: string
  runs: WorkflowRun[]
  selection: WorkflowRun | null
  currentOutcome?: Pick<WorkflowRun, "status" | "conclusion">
  page: number
  hasMore: boolean
  loading: boolean
  error?: string
  now: number
  onPage: (page: number) => void
  onReload: () => void
  onSelect: (run: WorkflowRun) => void
  onPrefetch?: (run: WorkflowRun) => void
  filter: RunFilter | null
  onFilter: (filter: RunFilter | null) => void
}

const ALL = "all"
const filterItems = [
  { value: ALL, label: "All runs" },
  ...Object.entries(runFilters).map(([value, label]) => ({ value, label })),
]

/** Narrow history to failed, running, succeeded or cancelled runs. */
function RunFilterSelect({ filter, onFilter, loading }: RunHistoryProps) {
  return (
    <Select
      items={filterItems}
      value={filter ?? ALL}
      onValueChange={(value) => onFilter(parseRunFilter(value))}
      disabled={loading}
    >
      <SelectTrigger size="sm" aria-label="Filter runs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {filterItems.map(({ value, label }) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// Hover intent before warming a run, so sweeping across the list stays cheap.
const PREFETCH_DELAY = 120

function RunRow({
  run,
  selected,
  outcome,
  now,
  onSelect,
  onPrefetch,
}: {
  run: WorkflowRun
  selected: boolean
  outcome: Pick<WorkflowRun, "status" | "conclusion">
  now: number
  onSelect: () => void
  onPrefetch?: () => void
}) {
  const intent = useRef<ReturnType<typeof setTimeout>>(undefined)
  const age = formatRelativeTime(run.created_at, now)
  const details = [`${run.name} #${run.run_number}`, run.head_branch].filter(
    Boolean
  )

  return (
    <div role="listitem">
      <Item
        size="sm"
        variant={selected ? "muted" : "default"}
        title={formatTimestamp(run.created_at) ?? undefined}
        // Local-time titles differ between the server and the browser.
        suppressHydrationWarning
        render={
          <button
            type="button"
            aria-current={selected || undefined}
            onClick={onSelect}
            onPointerEnter={() => {
              if (onPrefetch)
                intent.current = setTimeout(onPrefetch, PREFETCH_DELAY)
            }}
            onPointerLeave={() => clearTimeout(intent.current)}
            onFocus={onPrefetch}
          />
        }
      >
        <ItemMedia>
          <PipelineStatus state={getState(outcome)} compact />
        </ItemMedia>
        <ItemContent className="min-w-0">
          <div className="flex min-w-0 items-baseline justify-between gap-3">
            <ItemTitle className="min-w-0">
              <span className="truncate">{run.display_title || run.name}</span>
            </ItemTitle>
            {age && (
              <ItemDescription className="shrink-0">{age}</ItemDescription>
            )}
          </div>
          <ItemDescription className="truncate">
            {details.join(" · ")}
          </ItemDescription>
        </ItemContent>
      </Item>
    </div>
  )
}

function RunListSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-2.5">
      {Array.from({ length: 8 }, (_, index) => (
        <Item key={index} size="sm">
          <ItemMedia>
            <Skeleton className="h-5 w-7" />
          </ItemMedia>
          <ItemContent>
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-1/2" />
          </ItemContent>
        </Item>
      ))}
    </div>
  )
}

function RunListBody({
  runs,
  selection,
  currentOutcome,
  loading,
  error,
  now,
  filter,
  onSelect,
  onPrefetch,
}: RunHistoryProps) {
  if (loading)
    return (
      <>
        <span role="status" className="sr-only">
          Loading workflow runs
        </span>
        <RunListSkeleton />
      </>
    )
  if (error) return <CardDescription>Runs are unavailable.</CardDescription>
  if (!runs.length)
    return (
      <CardDescription>
        {filter
          ? `No ${runFilters[filter].toLowerCase()} runs on this page.`
          : "No workflow runs on this page."}
      </CardDescription>
    )
  return (
    <ItemGroup aria-label="Workflow runs" onKeyDown={moveFocus}>
      {runs.map((run) => {
        const selected = selection?.id === run.id
        return (
          <RunRow
            key={run.id}
            run={run}
            selected={selected}
            outcome={(selected && currentOutcome) || run}
            now={now}
            onSelect={() => onSelect(run)}
            onPrefetch={onPrefetch && (() => onPrefetch(run))}
          />
        )
      })}
    </ItemGroup>
  )
}

function RunPagination({ page, hasMore, loading, onPage }: RunHistoryProps) {
  if (page === 1 && !hasMore) return null
  return (
    <>
      <CardDescription>Page {page}</CardDescription>
      <ButtonGroup aria-label="Run history pages">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Newer runs"
          disabled={loading || page === 1}
          onClick={() => onPage(page - 1)}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} aria-hidden="true" />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Older runs"
          disabled={loading || !hasMore}
          onClick={() => onPage(page + 1)}
        >
          <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" />
        </Button>
      </ButtonGroup>
    </>
  )
}

function ReloadRuns({ loading, onReload }: RunHistoryProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Check for new runs"
            disabled={loading}
            onClick={onReload}
          />
        }
      >
        <HugeiconsIcon icon={RefreshIcon} aria-hidden="true" />
      </TooltipTrigger>
      <TooltipContent>Check for new runs</TooltipContent>
    </Tooltip>
  )
}

/** Desktop run history: a full-height panel beside the pipeline. */
export function RunHistoryCard(props: RunHistoryProps) {
  return (
    <Card
      size="sm"
      aria-busy={props.loading || undefined}
      className="h-full min-h-0"
    >
      <CardHeader>
        <CardTitle>
          <h2>Workflow runs</h2>
        </CardTitle>
        <CardAction className="flex items-center gap-1">
          <RunFilterSelect {...props} />
          <ReloadRuns {...props} />
        </CardAction>
      </CardHeader>
      <CardContent className="min-h-0 flex-1">
        <ScrollArea className="h-full">
          <RunListBody {...props} />
        </ScrollArea>
      </CardContent>
      {(props.page > 1 || props.hasMore) && (
        <CardFooter className="justify-between gap-2">
          <RunPagination {...props} />
        </CardFooter>
      )}
    </Card>
  )
}

/** Narrow-screen run history in a sheet that closes once a run is chosen. */
export function RunHistorySheet({
  search,
  ...props
}: RunHistoryProps & { search: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon" aria-label="Workflow runs" />
        }
      >
        <HugeiconsIcon icon={SidebarLeftIcon} aria-hidden="true" />
      </SheetTrigger>
      <SheetContent
        side="left"
        aria-busy={props.loading || undefined}
        className="data-[side=left]:w-[88%]"
      >
        <SheetHeader>
          <SheetTitle>Workflow runs</SheetTitle>
          <SheetDescription className="sr-only">
            Choose a run from {props.repository}.
          </SheetDescription>
        </SheetHeader>
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-4 px-6 pb-6">
          {search}
          <div className="flex items-center justify-between gap-2">
            <RunFilterSelect {...props} />
            <ReloadRuns {...props} />
          </div>
          <ScrollArea className="min-h-0">
            <RunListBody
              {...props}
              onSelect={(run) => {
                setOpen(false)
                props.onSelect(run)
              }}
            />
          </ScrollArea>
          <div className="flex items-center justify-between gap-2">
            <RunPagination {...props} />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
