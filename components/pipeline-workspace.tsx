"use client"

import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { GitBranchIcon } from "@hugeicons/core-free-icons"

import { AppHeader } from "@/components/app-header"
import { JobDetails } from "@/components/pipeline/job-details"
import { JobList } from "@/components/pipeline/job-list"
import { PipelineGraph } from "@/components/pipeline/pipeline-graph"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Toggle } from "@/components/ui/toggle"
import {
  fixtureGraph,
  FIXTURE_NOW,
  type Scenario,
} from "@/lib/pipeline/fixtures"

const scenarios: Array<{ value: Scenario; label: string }> = [
  { value: "failure", label: "Failed" },
  { value: "success", label: "Successful" },
  { value: "running", label: "Active" },
]

export function PipelineWorkspace() {
  const [scenario, setScenario] = useState<Scenario>("failure")
  const [selectedId, setSelectedId] = useState("2")
  const [showDependencies, setShowDependencies] = useState(true)
  const graph = fixtureGraph(scenario)
  const selected = graph.nodes.find((node) => node.id === selectedId)

  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-7xl space-y-6 p-6">
        <Card>
          <CardHeader>
            <CardTitle>
              <h1>Pipeline workspace</h1>
            </CardTitle>
            <CardDescription>Node application · CI</CardDescription>
            <div>
              <Badge variant="outline">
                Demo fixtures · GitHub not connected
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs
              value={scenario}
              onValueChange={(value) => {
                const match = scenarios.find((item) => item.value === value)
                if (match) setScenario(match.value)
              }}
            >
              <TabsList aria-label="Demo scenario">
                {scenarios.map(({ value, label }) => (
                  <TabsTrigger key={value} value={value}>
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {scenarios.map(({ value }) => (
                <TabsContent key={value} value={value}>
                  <PipelineGraph
                    graph={graph}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    showDependencies={showDependencies}
                  />
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
          <CardFooter>
            <div className="flex w-full flex-wrap items-center justify-between gap-4">
              <CardDescription>
                {showDependencies
                  ? "Connections use an explicit demo dependency map."
                  : "Dependencies unavailable. Jobs are shown without connections."}
              </CardDescription>
              <Toggle
                variant="outline"
                pressed={showDependencies}
                onPressedChange={setShowDependencies}
                aria-label="Show dependencies"
              >
                <HugeiconsIcon icon={GitBranchIcon} aria-hidden="true" />
                Dependencies
              </Toggle>
            </div>
          </CardFooter>
        </Card>
        <section
          className="grid items-start gap-6 lg:grid-cols-2"
          aria-label="Job inspection"
        >
          <JobList
            nodes={graph.nodes}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
          {selected && <JobDetails data={selected.data} now={FIXTURE_NOW} />}
        </section>
      </main>
    </>
  )
}
