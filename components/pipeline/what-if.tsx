import {
  Cancel01Icon,
  DashboardSpeed02Icon,
  RotateLeft01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CardDescription, CardTitle } from "@/components/ui/card"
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
import { Slider } from "@/components/ui/slider"
import type { Opportunity, RunModel, Simulation } from "@/lib/pipeline/simulate"
import { formatDuration } from "@/lib/pipeline/state"
import { moveFocus } from "./list-navigation"

export type Overrides = Record<string, number>

function Row({
  label,
  durationMs,
  scale,
  variant,
  note,
}: {
  label: string
  durationMs: number
  scale: number
  variant: "secondary" | "default"
  note?: string
}) {
  return (
    <Item size="xs">
      <ItemContent className="w-24 flex-none sm:w-28">
        <ItemDescription>{label}</ItemDescription>
        {note && <ItemTitle>{note}</ItemTitle>}
      </ItemContent>
      <div className="relative h-5 min-w-0 flex-1">
        <Badge
          variant={variant}
          aria-hidden="true"
          className="absolute inset-y-0 left-0"
          style={{ width: `${Math.max(2, scale * 100)}%` }}
        />
      </div>
      <ItemActions className="w-16 justify-end">
        <ItemTitle>{formatDuration(durationMs)}</ItemTitle>
      </ItemActions>
    </Item>
  )
}

/** Shorten jobs hypothetically and see when the run would have finished. */
export function WhatIf({
  model,
  baseline,
  simulated,
  ranked,
  overrides,
  selectedId,
  onOverrides,
  onSelect,
}: {
  model: RunModel
  baseline: Simulation
  simulated: Simulation
  ranked: Opportunity[]
  overrides: Overrides
  selectedId: string
  onOverrides: (overrides: Overrides) => void
  onSelect: (id: string) => void
}) {
  const name = (id: string) => model.jobs.get(id)?.name ?? id
  const saved = baseline.durationMs - simulated.durationMs
  const selected = model.jobs.get(selectedId)
  const selectedRank = ranked.find(({ id }) => id === selectedId)
  const current = selected ? (overrides[selected.id] ?? selected.durationMs) : 0
  const max = selected ? Math.max(selected.durationMs * 2, 60_000) : 0
  const changed = Object.keys(overrides)
  const set = (id: string, value: number) => {
    const next = { ...overrides }
    if (value === model.jobs.get(id)?.durationMs) delete next[id]
    else next[id] = value
    onOverrides(next)
  }
  const gains = ranked.filter(({ instantMs }) => instantMs > 0).slice(0, 6)

  return (
    <ScrollArea className="h-[min(60dvh,34rem)] min-h-80">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 pr-3">
        <section aria-label="Run time" className="grid grid-cols-[minmax(0,1fr)] gap-1">
          <CardDescription>
            From the first job starting to the last one finishing.
          </CardDescription>
          <Row
            label="As it ran"
            durationMs={baseline.durationMs}
            scale={1}
            variant="secondary"
          />
          <Row
            label="With changes"
            durationMs={simulated.durationMs}
            scale={simulated.durationMs / Math.max(1, baseline.durationMs)}
            variant="default"
            note={
              saved > 0
                ? `−${formatDuration(saved)}`
                : saved < 0
                  ? `+${formatDuration(-saved)}`
                  : undefined
            }
          />
          <div aria-live="polite" className="sr-only">
            {`Run would take ${formatDuration(simulated.durationMs)}`}
          </div>
        </section>

        <section aria-labelledby="what-if-job" className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-1">
            <CardTitle>
              <h3 id="what-if-job">Change a job</h3>
            </CardTitle>
            <CardDescription>
              {selected
                ? selected.observed
                  ? `${selected.name} took ${formatDuration(selected.durationMs)}. ${
                      selectedRank?.slackMs
                        ? `It could take ${formatDuration(selectedRank.slackMs)} longer without delaying the run.`
                        : "It is on the critical path."
                    }`
                  : `${selected.name} did not run, so its timing cannot change.`
                : "Select a job to change how long it takes."}
            </CardDescription>
          </div>
          {selected?.observed && (
            <>
              <Slider
                aria-label={`Duration of ${selected.name}`}
                min={0}
                max={max}
                step={1000}
                value={[Math.min(current, max)]}
                onValueChange={(value) =>
                  set(selected.id, Array.isArray(value) ? value[0] : value)
                }
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ItemDescription>
                  {formatDuration(current)} instead of{" "}
                  {formatDuration(selected.durationMs)}
                </ItemDescription>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => set(selected.id, 0)}
                  >
                    Instant
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      set(selected.id, Math.round(selected.durationMs / 2))
                    }
                  >
                    Half
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!(selected.id in overrides)}
                    onClick={() => set(selected.id, selected.durationMs)}
                  >
                    <HugeiconsIcon
                      icon={RotateLeft01Icon}
                      aria-hidden="true"
                      data-icon="inline-start"
                    />
                    Reset
                  </Button>
                </div>
              </div>
            </>
          )}
          {changed.length > 0 && (
            <ItemGroup aria-label="Changed jobs">
              {changed.map((id) => (
                <Item key={id} size="xs" variant="muted" role="listitem">
                  <ItemContent className="min-w-0">
                    <ItemTitle className="max-w-full" title={name(id)}>
                      <span className="truncate">{name(id)}</span>
                    </ItemTitle>
                    <ItemDescription>
                      {formatDuration(model.jobs.get(id)!.durationMs)} →{" "}
                      {formatDuration(overrides[id])}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Undo change to ${name(id)}`}
                      onClick={() => set(id, model.jobs.get(id)!.durationMs)}
                    >
                      <HugeiconsIcon icon={Cancel01Icon} aria-hidden="true" />
                    </Button>
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
          )}
        </section>

        <section aria-labelledby="what-if-path" className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-1">
            <CardTitle>
              <h3 id="what-if-path">Critical path</h3>
            </CardTitle>
            <CardDescription>
              These jobs decide when the run ends
              {changed.length ? " with your changes" : ""}. Time spent waiting
              for a runner counts too.
            </CardDescription>
          </div>
          <ItemGroup aria-label="Critical path" onKeyDown={moveFocus}>
            {simulated.criticalPath.map((id, index) => {
              const job = model.jobs.get(id)!
              const timing = simulated.timing.get(id)!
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
                      <Badge variant="outline">{index + 1}</Badge>
                    </ItemMedia>
                    <ItemContent className="min-w-0">
                      <ItemTitle className="max-w-full" title={job.name}>
                        <span className="truncate">{job.name}</span>
                      </ItemTitle>
                      <ItemDescription>
                        {job.queueMs >= 1000 &&
                          `Waited ${formatDuration(job.queueMs)} · `}
                        Ran {formatDuration(timing.end - timing.start)}
                      </ItemDescription>
                    </ItemContent>
                  </Item>
                </div>
              )
            })}
          </ItemGroup>
        </section>

        <section aria-labelledby="what-if-gains" className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-1">
            <CardTitle>
              <h3 id="what-if-gains">Where speed-ups pay off</h3>
            </CardTitle>
            <CardDescription>
              The most each job could save as the run ran: instantly, or at half
              its time. Other jobs have slack, so making them faster would not
              end the run sooner.
            </CardDescription>
          </div>
          <ItemGroup aria-label="Speed-up opportunities" onKeyDown={moveFocus}>
            {gains.map(({ id, durationMs, instantMs, halvedMs }) => (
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
                    <HugeiconsIcon
                      icon={DashboardSpeed02Icon}
                      aria-hidden="true"
                    />
                  </ItemMedia>
                  <ItemContent className="min-w-0">
                    <ItemTitle className="max-w-full" title={name(id)}>
                      <span className="truncate">{name(id)}</span>
                    </ItemTitle>
                    <ItemDescription>
                      Takes {formatDuration(durationMs)} · half the time saves{" "}
                      {formatDuration(halvedMs)}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <ItemDescription>
                      up to −{formatDuration(instantMs)}
                    </ItemDescription>
                  </ItemActions>
                </Item>
              </div>
            ))}
          </ItemGroup>
        </section>

        <CardDescription>
          Replays this run from its verified dependencies with the same runner
          waits. Concurrency limits, shared caches and runner contention are not
          modelled
          {model.untimed.length
            ? `; ${model.untimed.length} job${model.untimed.length === 1 ? "" : "s"} without timing count as instant`
            : ""}
          .
        </CardDescription>
      </div>
    </ScrollArea>
  )
}
