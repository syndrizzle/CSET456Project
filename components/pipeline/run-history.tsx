import type { ReactNode } from "react"
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import type { WorkflowRun } from "@/lib/github/types"
import { getState, type JobState } from "@/lib/pipeline/model"
import type { Scenario } from "@/lib/pipeline/fixtures"
import { PipelineStatus } from "./pipeline-status"

const demoRuns: Array<{
  value: Scenario
  name: string
}> = [
  { value: "failure", name: "Failed" },
  { value: "success", name: "Successful" },
  { value: "running", name: "Active" },
]

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeZone: "UTC",
})

function RunRow({
  selected,
  title,
  detail,
  status,
  onSelect,
}: {
  selected: boolean
  title: string
  detail?: string
  status: JobState
  onSelect: () => void
}) {
  return (
    <div role="listitem">
      <Item
        size="xs"
        variant={selected ? "muted" : "default"}
        render={
          <button type="button" aria-pressed={selected} onClick={onSelect} />
        }
      >
        <ItemContent className="min-w-0">
          <ItemTitle className="text-left [overflow-wrap:anywhere]">
            {title}
          </ItemTitle>
          {detail && (
            <ItemDescription className="[overflow-wrap:anywhere]">
              {detail}
            </ItemDescription>
          )}
        </ItemContent>
        <ItemActions>
          <PipelineStatus state={status} />
        </ItemActions>
      </Item>
    </div>
  )
}

export function DemoHistory({
  scenario,
  onScenario,
}: {
  scenario: Scenario
  onScenario: (scenario: Scenario) => void
}) {
  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>
          <h2>Demo runs</h2>
        </CardTitle>
        <CardDescription>
          <Badge variant="outline">Fixture data</Badge>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div
          role="group"
          aria-label="Demo runs"
          className="flex flex-wrap gap-2 lg:grid"
        >
          {demoRuns.map(({ value, name }) => (
            <Button
              key={value}
              variant={value === scenario ? "secondary" : "outline"}
              aria-pressed={value === scenario}
              onClick={() => onScenario(value)}
            >
              {name}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export function RunHistory({
  runs,
  selection,
  currentOutcome,
  page,
  hasMore,
  loading,
  children,
  onPage,
  onSelect,
}: {
  runs: WorkflowRun[]
  selection: WorkflowRun | null
  currentOutcome?: Pick<WorkflowRun, "status" | "conclusion">
  page: number
  hasMore: boolean
  loading: boolean
  children?: ReactNode
  onPage: (page: number) => void
  onSelect: (run: WorkflowRun) => void
}) {
  return (
    <Card aria-busy={loading || undefined}>
      <CardHeader>
        <CardTitle>
          <h2>Workflow runs</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {children}
        {!!runs.length && (
          <ItemGroup
            aria-label="Workflow runs"
            className="max-h-80 overflow-y-auto p-1"
          >
            {runs.map((run) => {
              const selected = selection?.id === run.id
              return (
                <RunRow
                  key={run.id}
                  selected={selected}
                  title={`${run.name} #${run.run_number}`}
                  detail={`${run.head_branch ? `${run.head_branch} · ` : ""}${dateFormatter.format(new Date(run.created_at))}`}
                  status={getState((selected && currentOutcome) || run)}
                  onSelect={() => onSelect(run)}
                />
              )
            })}
          </ItemGroup>
        )}
      </CardContent>
      {(page > 1 || hasMore) && (
        <CardFooter className="justify-between gap-2">
          <CardDescription>Page {page}</CardDescription>
          <ButtonGroup aria-label="Run history pages">
            <Button
              variant="outline"
              size="icon"
              aria-label="Newer runs"
              disabled={loading || page === 1}
              onClick={() => onPage(page - 1)}
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Older runs"
              disabled={loading || !hasMore}
              onClick={() => onPage(page + 1)}
            >
              <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" />
            </Button>
          </ButtonGroup>
        </CardFooter>
      )}
    </Card>
  )
}
